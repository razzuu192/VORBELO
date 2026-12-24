import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { AiEvent, AiProvider, AiRequest } from "./types";

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export class AnthropicProvider implements AiProvider {
  readonly company = "Anthropic (Claude)";
  private readonly client: Anthropic;

  constructor(apiKey: string, private readonly model: string, private readonly effort: Effort) {
    this.client = new Anthropic({ apiKey, timeout: 60_000 });
  }

  async *stream({ instructions, context, turns, signal }: AiRequest): AsyncGenerator<AiEvent> {
    const stream = this.client.beta.messages.stream(
      {
        model: this.model,
        max_tokens: 4096, // Replies are short by design; this caps the cost of one message.
        output_config: { effort: this.effort },
        // If a safety classifier declines, the API retries on a suitable model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [
          { type: "text", text: instructions, cache_control: { type: "ephemeral" } },
          { type: "text", text: context },
        ],
        messages: turns,
      },
      { signal },
    );
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield { type: "text", text: event.delta.text };
      }
    }
    const { stop_reason, usage } = await stream.finalMessage();
    yield {
      type: "end",
      reason: stop_reason === "refusal" ? "refused" : stop_reason === "max_tokens" ? "length" : "complete",
      // Cache reads are counted at the full input price, so the budget errs on the safe side.
      inputTokens: usage.input_tokens + Math.ceil((usage.cache_creation_input_tokens ?? 0) * 1.25) + (usage.cache_read_input_tokens ?? 0),
      outputTokens: usage.output_tokens,
    };
  }
}
