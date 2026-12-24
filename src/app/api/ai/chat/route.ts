import { z } from "zod";
import { CONCEPT_IDS, LESSON_IDS } from "@/core/content";
import { LANG_CODES } from "@/core/languages";
import { budgetReached, getAi, recordUsage } from "@/server/ai";
import { buildContext, INSTRUCTIONS } from "@/server/ai/prompt";
import { env } from "@/server/env";
import { HttpError, readJson, requireAdult, route } from "@/server/http";
import { clientIp, limit } from "@/server/rate-limit";

const schema = z.object({
  ui: z.enum(LANG_CODES),
  target: z.enum(LANG_CODES),
  lesson: z.enum(LESSON_IDS).optional(),
  concept: z.enum(CONCEPT_IDS).optional(),
  known: z.array(z.enum(CONCEPT_IDS)).max(CONCEPT_IDS.length).default([]),
  turns: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) }))
    .min(1)
    .max(20)
    .refine((t) => t[0]?.role === "user" && t.at(-1)?.role === "user"),
});

/** Streams one JSON object per line: {text} pieces, then {end}. */
export const POST = route(async (req) => {
  const ai = getAi();
  if (!ai) throw new HttpError(503, "not_configured");
  requireAdult(req);
  const body = await readJson(req, schema, 200_000);
  const ip = clientIp(req);
  await limit("ai-minute", ip, 10, 60);
  await limit("ai-day", ip, env.aiPerDay, 86_400);
  if (await budgetReached()) throw new HttpError(503, "budget_reached");

  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(data)}\n`));
      const context = buildContext(body);
      let written = 0;
      let counted = false;
      try {
        for await (const e of ai.stream({ instructions: INSTRUCTIONS, context, turns: body.turns, signal: abort.signal })) {
          if (e.type === "text") {
            written += e.text.length;
            send({ text: e.text });
          } else {
            counted = true;
            await recordUsage(e.inputTokens, e.outputTokens);
            send({ end: e.reason });
          }
        }
        controller.close();
      } catch (error) {
        // A stopped reply is still billed but reports no totals. Count a high
        // estimate, so stopping replies cannot slip past the monthly budget.
        if (!counted && (written > 0 || abort.signal.aborted)) {
          const read = INSTRUCTIONS.length + context.length + body.turns.reduce((n, t) => n + t.content.length, 0);
          await recordUsage(Math.ceil(read / 2), Math.ceil(written / 2) + 200).catch(() => {});
        }
        if (abort.signal.aborted) return;
        console.error("[lingua] ai", error instanceof Error ? error.name : "error");
        send({ end: "error" });
        controller.close();
      }
    },
    cancel: () => abort.abort(),
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
});
