import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";
import { HttpError, json, route } from "@/server/http";
import { purgeExpired } from "@/server/rate-limit";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Call daily with "Authorization: Bearer <CRON_SECRET>" to apply the retention schedule. */
export const GET = route(async (req) => {
  const secret = env.cronSecret;
  if (!secret) throw new HttpError(503, "not_configured");
  if (!timingSafeEqual(digest(req.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) throw new HttpError(401, "unauthorized");
  await purgeExpired();
  return json({ ok: true });
});
