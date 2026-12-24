import { z } from "zod";
import { LANG_CODES } from "@/core/languages";
import { aiReports, getDb } from "@/server/db";
import { json, readJson, route } from "@/server/http";
import { clientIp, limit } from "@/server/rate-limit";

const schema = z.object({
  reason: z.enum(["inaccurate", "inappropriate", "harmful"]),
  reply: z.string().trim().min(1).max(20_000),
  language: z.enum(LANG_CODES),
});

export const POST = route(async (req) => {
  const body = await readJson(req, schema);
  await limit("report", clientIp(req), 20, 86_400);
  const db = await getDb();
  const [row] = await db.insert(aiReports).values(body).returning({ id: aiReports.id });
  return json({ id: row!.id.slice(0, 8) }, 201);
});
