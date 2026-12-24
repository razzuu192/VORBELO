import "server-only";
import { eq, sql } from "drizzle-orm";
import { aiUsage, getDb } from "../db";
import { env, isProduction } from "../env";
import { AnthropicProvider, type Effort } from "./anthropic";
import { GeminiProvider } from "./gemini";
import type { AiProvider } from "./types";

const EFFORTS: readonly Effort[] = ["low", "medium", "high", "xhigh", "max"];

export function getAi(): AiProvider | null {
  if (env.aiProvider === "anthropic" && env.anthropicKey) {
    return new AnthropicProvider(env.anthropicKey, env.aiModel, EFFORTS.find((e) => e === env.aiEffort) ?? "low");
  }
  // Local trials only: see the terms noted in gemini.ts.
  if (env.aiProvider === "gemini" && env.geminiKey && !isProduction) return new GeminiProvider(env.geminiKey, env.aiModel);
  return null;
}

const month = () => new Date().toISOString().slice(0, 7);

export async function budgetReached(): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select({ cost: aiUsage.costUsd }).from(aiUsage).where(eq(aiUsage.month, month()));
  return (row?.cost ?? 0) >= env.aiBudgetUsd;
}

/** Totals per month only. Nothing links usage to a person. */
export async function recordUsage(inputTokens: number, outputTokens: number) {
  const db = await getDb();
  const costUsd = (inputTokens * env.aiPriceInput + outputTokens * env.aiPriceOutput) / 1_000_000;
  await db.insert(aiUsage).values({ month: month(), requests: 1, inputTokens, outputTokens, costUsd }).onConflictDoUpdate({
    target: aiUsage.month,
    set: {
      requests: sql`${aiUsage.requests} + 1`,
      inputTokens: sql`${aiUsage.inputTokens} + excluded.input_tokens`,
      outputTokens: sql`${aiUsage.outputTokens} + excluded.output_tokens`,
      costUsd: sql`${aiUsage.costUsd} + excluded.cost_usd`,
    },
  });
}
