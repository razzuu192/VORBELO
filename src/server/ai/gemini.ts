import "server-only";
import type { AiEvent, AiProvider, AiRequest } from "./types";

interface Chunk {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
}

/**
 * Google Gemini, for trying Vorbelo AI on your own computer. Google's terms
 * (aistudio.google.com/docs/terms) do not allow the free tier for apps offered
 * to people in the EEA, Switzerland or the UK, and require users to be 18+.
 * getAi() therefore never returns it in production.
 */
export class GeminiProvider implements AiProvider {
  readonly company = "Google (Gemini)";

  constructor(private readonly apiKey: string, private readonly model: string) {}

  async *stream({ instructions, context, turns, signal }: AiRequest): AsyncGenerator<AiEvent> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:streamGenerateContent?alt=sse`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }, { text: context }] },
        contents: turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
        // Learners wait for these answers. The small model stays quick at MEDIUM and explains grammar better with it.
        generationConfig: { maxOutputTokens: 4096, thinkingConfig: { thinkingLevel: this.model.includes("-lite") ? "MEDIUM" : "LOW" } },
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
    });
    if (!res.ok || !res.body) {
      await res.body?.cancel();
      const error = new Error("Gemini request failed");
      error.name = `GeminiHttp${res.status}`; // Only the name is logged. 429 means the free quota is used up.
      throw error;
    }

    let finish: string | undefined;
    let blocked = false;
    let inputTokens = 0;
    let outputTokens = 0;
    for await (const chunk of readEvents(res.body)) {
      const candidate = chunk.candidates?.[0];
      for (const part of candidate?.content?.parts ?? []) {
        if (part.text && !part.thought) yield { type: "text", text: part.text };
      }
      finish = candidate?.finishReason ?? finish;
      blocked ||= Boolean(chunk.promptFeedback?.blockReason);
      const usage = chunk.usageMetadata; // Running totals, so the last one counts.
      if (usage) {
        inputTokens = usage.promptTokenCount ?? inputTokens;
        outputTokens = (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0);
      }
    }
    if (!blocked && !finish) {
      const error = new Error("Gemini reply ended early");
      error.name = "GeminiEndedEarly";
      throw error;
    }
    yield {
      type: "end",
      reason: finish === "MAX_TOKENS" ? "length" : !blocked && finish === "STOP" ? "complete" : "refused",
      inputTokens,
      outputTokens,
    };
  }
}

async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<Chunk> {
  const decoder = new TextDecoder();
  let buffer = "";
  const reader = body.getReader();
  try {
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      buffer += decoder.decode(read.value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) if (line.startsWith("data:")) yield JSON.parse(line.slice(5)) as Chunk;
    }
  } finally {
    await reader.cancel().catch(() => {}); // Also runs when the learner stops the reply.
  }
  if (buffer.startsWith("data:")) yield JSON.parse(buffer.slice(5)) as Chunk;
}
