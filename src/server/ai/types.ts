export interface AiTurn { role: "user" | "assistant"; content: string }

export interface AiRequest {
  /** Fixed teaching instructions, identical for everyone, so providers can cache them. */
  instructions: string;
  /** What this learner is doing right now. No identity, only lesson context. */
  context: string;
  turns: AiTurn[];
  signal: AbortSignal;
}

export type AiEvent =
  | { type: "text"; text: string }
  | { type: "end"; reason: "complete" | "refused" | "length"; inputTokens: number; outputTokens: number };

/** Implement this to add another AI company. Nothing else in the app changes. */
export interface AiProvider {
  /** Shown to people before they send anything. */
  readonly company: string;
  stream(request: AiRequest): AsyncIterable<AiEvent>;
}
