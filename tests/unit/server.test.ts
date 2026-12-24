import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeWav, SAMPLE_RATE } from "@/core/wav";
import { buildContext, INSTRUCTIONS } from "@/server/ai/prompt";
import { describe as describeError, readBytes, route } from "@/server/http";
import { hashPassword, isCommonPassword, verifyPassword } from "@/server/password";
import { clientIp } from "@/server/rate-limit";
import { AzureVoice, buildSsml, parseResult } from "@/server/voice/azure";
import { isRecording } from "@/server/voice/wav";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("passwords", () => {
  it("verifies the right one and rejects others", async () => {
    const hash = await hashPassword("corect cal baterie agrafă");
    expect(hash).not.toContain("corect");
    expect(await verifyPassword("corect cal baterie agrafă", hash)).toBe(true);
    expect(await verifyPassword("corect cal baterie agrafa", hash)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
  it("spots easy passwords", () => {
    for (const p of ["123456789012", "aaaaaaaaaaaa", "abcabcabcabc", "Password1234", "maria.pop2026"]) expect(isCommonPassword(p, "maria.pop@example.com"), p).toBe(true);
    for (const p of ["corect cal baterie", "xK9#mvQ2!pLw"]) expect(isCommonPassword(p, "maria.pop@example.com"), p).toBe(false);
  });
});

describe("client address", () => {
  const req = (xff?: string) => new Request("http://x/", { headers: xff ? { "x-forwarded-for": xff } : {} });
  it("ignores addresses the client made up", () => {
    expect(clientIp(req("1.1.1.1, 203.0.113.9"))).toBe("203.0.113.9");
    vi.stubEnv("TRUSTED_PROXY_HOPS", "2");
    expect(clientIp(req("6.6.6.6, 203.0.113.9, 10.0.0.1"))).toBe("203.0.113.9");
    expect(clientIp(req())).toBe("unknown");
  });
  it("groups IPv6 by network", () => {
    expect(clientIp(req("2001:db8:1:2:aaaa::1"))).toBe(clientIp(req("2001:db8:1:2:bbbb::2")));
  });
});

describe("request wrapper", () => {
  const post = (origin?: string) => new Request("http://localhost:3000/api/x", { method: "POST", headers: origin ? { origin } : {} });
  it("refuses writes from other sites", async () => {
    const handler = vi.fn(async () => new Response("ok"));
    expect((await route(handler)(post("https://evil.example"))).status).toBe(403);
    expect((await route(handler)(post())).status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
    expect((await route(handler)(post("http://localhost:3000"))).status).toBe(200);
  });
  it("hides internal errors and keeps personal data out of logs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await route(async () => { throw new Error("Failed query: insert into users values maria@example.com"); })(post("http://localhost:3000"));
    expect(res.status).toBe(500);
    expect(await res.text()).toBe('{"error":"server_error"}');
    expect(JSON.stringify(log.mock.calls)).not.toContain("maria");
    expect(describeError(Object.assign(new Error("secret"), { code: "23505" }))).toBe("Error 23505");
  });
  it("stops reading bodies that are too large", async () => {
    await expect(readBytes(new Request("http://x", { method: "POST", body: "x".repeat(100) }), 50)).rejects.toMatchObject({ status: 413 });
  });
});

describe("recordings", () => {
  it("accepts our WAV format only", () => {
    const wav = encodeWav(new Float32Array(SAMPLE_RATE));
    expect(isRecording(wav)).toBe(true);
    expect(isRecording(wav.subarray(0, 100))).toBe(false);
    expect(isRecording(encodeWav(new Float32Array(SAMPLE_RATE * 25)))).toBe(false);
    const stereo = wav.slice(); stereo[22] = 2;
    expect(isRecording(stereo)).toBe(false);
  });
});

describe("Azure speech", () => {
  it("escapes text in SSML", () => {
    const s = buildSsml(`a<b>&"'`, "en-GB", "en-GB-SoniaNeural", true);
    expect(s).toContain("a&lt;b&gt;&amp;&quot;&apos;");
    expect(s).toContain('rate="-35%"');
    expect(buildSsml("a", "en-GB", "x", false)).not.toContain("prosody");
    expect(buildSsml("a", "en-GB", "x", false, 18)).toContain('<prosody pitch="+18%">a</prosody>');
  });
  it("reads transcripts, scores and silence", () => {
    expect(parseResult({ RecognitionStatus: "NoMatch" })).toBeNull();
    expect(parseResult({ RecognitionStatus: "Success", DisplayText: "" })).toBeNull();
    expect(parseResult({ RecognitionStatus: "Success", NBest: [{ Display: "Hola." }] })).toEqual({ text: "Hola." });
    const r = parseResult({ RecognitionStatus: "Success", NBest: [{ Display: "Hola.", PronScore: 91.6, AccuracyScore: 90, FluencyScore: 95, CompletenessScore: 100, Words: [{ Word: "hola", AccuracyScore: 90.2, ErrorType: "None" }, { Word: "x", ErrorType: "Omission" }] }] });
    expect(r?.pronunciation).toMatchObject({ overall: 92, words: [{ word: "hola", score: 90, error: "none" }, { word: "x", score: 0, error: "omission" }] });
  });
  it("sends the key only in a header and asks for assessment only with a reference", async () => {
    const calls: [string, RequestInit][] = [];
    vi.stubGlobal("fetch", async (u: string, i: RequestInit) => { calls.push([u, i]); return Response.json({ RecognitionStatus: "NoMatch" }); });
    const voice = new AzureVoice("test-key", "westeurope");
    const wav = encodeWav(new Float32Array(SAMPLE_RATE));
    expect(await voice.listen({ wav, locale: "es-ES" })).toBeNull();
    await voice.listen({ wav, locale: "es-ES", reference: "¡Hola!" });
    expect(calls[0]![0]).not.toContain("test-key");
    expect(calls[0]![1].headers).not.toHaveProperty("Pronunciation-Assessment");
    const header = (calls[1]![1].headers as Record<string, string>)["Pronunciation-Assessment"]!;
    expect(JSON.parse(Buffer.from(header, "base64").toString("utf8"))).toMatchObject({ ReferenceText: "¡Hola!" });
  });
  it("refuses a region that could redirect the key elsewhere", () => {
    expect(() => new AzureVoice("k", "evil.example/")).toThrow();
  });
});

describe("AI teacher", () => {
  it("knows the lesson, level and languages but nothing about who is asking", () => {
    const c = buildContext({ ui: "ro", target: "es", lesson: "greetings", concept: "hello", known: ["hello", "coffee"] });
    expect(c).toContain("Interface language: Romanian");
    expect(c).toContain("Learning: Spanish");
    expect(c).toContain("Current lesson: greetings");
    expect(c).toContain("Already learned: ");
    expect(c).not.toMatch(/@|user id|email/i);
  });
  it("is told to be honest about being an AI, about doubt and about danger", () => {
    for (const rule of ["You are an AI system", "If you are not sure, say so", "112", "Never shame", "never claim to judge the learner's pronunciation", "Do not write how it sounds"]) expect(INSTRUCTIONS).toContain(rule);
  });
});
