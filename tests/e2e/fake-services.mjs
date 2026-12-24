// Loaded only into the "connected" test server. Answers in place of Anthropic,
// Azure Speech and Resend, and writes down what Vorbelo tried to send them.
import { appendFileSync } from "node:fs";

const real = globalThis.fetch;
const log = (entry) => process.env.FAKE_LOG && appendFileSync(process.env.FAKE_LOG, `${JSON.stringify(entry)}\n`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function silence() {
  const samples = 3200;
  const b = Buffer.alloc(44 + samples * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + samples * 2, 4); b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(samples * 2, 40);
  return b;
}

function claude(body) {
  const question = JSON.stringify(body.messages.at(-1).content);
  if (question.includes("TEST-FAIL")) {
    return Response.json({ type: "error", error: { type: "invalid_request_error", message: "secret detail" } }, { status: 400 });
  }
  const refused = question.includes("TEST-REFUSE");
  const pieces = refused ? [] : question.includes("TEST-SLOW") ? Array.from({ length: 200 }, (_, i) => `word${i} `) : question.includes("TEST-SAY") ? ["<spe", "ak/>Say <e", "s>Hola</es> to a friend."] : ["Test ", "reply: ", "<b>¡hola!</b>"];
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      const send = (type, data) => { try { c.enqueue(encoder.encode(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`)); } catch { /* Stopped. */ } };
      send("message_start", { message: { id: "msg_test", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1 } } });
      if (pieces.length) {
        send("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
        for (const text of pieces) {
          send("content_block_delta", { index: 0, delta: { type: "text_delta", text } });
          if (pieces.length > 10) await wait(100);
        }
        send("content_block_stop", { index: 0 });
      }
      send("message_delta", { delta: { stop_reason: refused ? "refusal" : "end_turn", stop_sequence: null }, usage: { output_tokens: 20 } });
      send("message_stop", {});
      try { c.close(); } catch { /* Stopped. */ }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream" } });
}

globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return real(input, init);
  if (url.hostname === "api.anthropic.com") {
    const body = JSON.parse(init.body);
    log({ to: "anthropic", body });
    return claude(body);
  }
  if (url.hostname === "api.resend.com") {
    log({ to: "resend", body: JSON.parse(init.body) });
    return Response.json({ id: "test" });
  }
  if (url.hostname.endsWith(".tts.speech.microsoft.com")) return new Response(silence(), { headers: { "content-type": "audio/mpeg" } });
  if (url.hostname.endsWith(".stt.speech.microsoft.com")) {
    log({ to: "azure-listen", url: url.href, bytes: init.body.byteLength });
    return Response.json({
      RecognitionStatus: "Success", DisplayText: "Hola.",
      NBest: [{ Display: "Hola.", AccuracyScore: 91, FluencyScore: 88, CompletenessScore: 100, PronScore: 90, Words: [{ Word: "hola", AccuracyScore: 91, ErrorType: "None" }] }],
    });
  }
  throw new Error(`Test server tried to reach ${url.hostname}`);
};
