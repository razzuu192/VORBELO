import { afterEach, describe, expect, it, vi } from "vitest";
import { GeminiProvider } from "@/server/ai/gemini";
import type { AiEvent } from "@/server/ai/types";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

/** Answers with the given bytes, cut into small pieces the way a network does. */
function reply(text: string, status = 200) {
  const bytes = new TextEncoder().encode(text);
  const fake = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response(new ReadableStream<Uint8Array>({
    start(c) { for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7)); c.close(); },
  }), { status }));
  vi.stubGlobal("fetch", fake);
  return fake;
}
const sse = (...chunks: unknown[]) => chunks.map((c) => `data: ${JSON.stringify(c)}\r\n\r\n`).join("");
const say = (parts: unknown[], finishReason?: string) => ({ candidates: [{ content: { role: "model", parts }, finishReason }] });

async function ask() {
  const events: AiEvent[] = [];
  const turns = [{ role: "user" as const, content: "a" }, { role: "assistant" as const, content: "b" }, { role: "user" as const, content: "c" }];
  const ai = new GeminiProvider("k-test", "gemini-3.8-flash");
  for await (const e of ai.stream({ instructions: "I", context: "C", turns, signal: new AbortController().signal })) events.push(e);
  return events;
}

describe("Gemini", () => {
  it("sends the conversation and keeps the key out of the address", async () => {
    const fake = reply(sse(say([{ text: "x" }], "STOP")));
    await ask();
    const [url, init] = fake.mock.calls[0]!;
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:streamGenerateContent?alt=sse");
    expect(init.headers).toMatchObject({ "x-goog-api-key": "k-test" });
    const body = JSON.parse(String(init.body));
    expect(body.contents.map((c: { role: string }) => c.role)).toEqual(["user", "model", "user"]);
    expect(body.systemInstruction.parts).toEqual([{ text: "I" }, { text: "C" }]);
  });
  it("streams text, hides thoughts and counts them", async () => {
    reply(sse(
      say([{ text: "secret", thought: true }]),
      say([{ text: "Bună " }]),
      { ...say([{ text: "ziua 你好" }], "STOP"), usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 4, thoughtsTokenCount: 6 } },
    ));
    expect(await ask()).toEqual([
      { type: "text", text: "Bună " },
      { type: "text", text: "ziua 你好" },
      { type: "end", reason: "complete", inputTokens: 10, outputTokens: 10 },
    ]);
  });
  it("tells refusals and cut replies apart", async () => {
    reply(sse({ promptFeedback: { blockReason: "SAFETY" } }));
    expect((await ask()).at(-1)).toMatchObject({ reason: "refused" });
    reply(sse(say([{ text: "x" }], "SAFETY")));
    expect((await ask()).at(-1)).toMatchObject({ reason: "refused" });
    reply(sse(say([{ text: "x" }], "MAX_TOKENS")));
    expect((await ask()).at(-1)).toMatchObject({ reason: "length" });
  });
  it("fails clearly on errors and broken connections", async () => {
    reply("secret detail", 429);
    await expect(ask()).rejects.toMatchObject({ name: "GeminiHttp429", message: "Gemini request failed" });
    reply(sse(say([{ text: "half" }])));
    await expect(ask()).rejects.toThrow("ended early");
  });
  it("is never used on a public site", async () => {
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "k-test");
    vi.stubEnv("NODE_ENV", "development");
    expect((await import("@/server/ai")).getAi()?.company).toBe("Google (Gemini)");
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "production");
    expect((await import("@/server/ai")).getAi()).toBeNull();
  });
});
