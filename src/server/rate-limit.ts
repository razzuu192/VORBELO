import "server-only";
import { createHmac } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { aiReports, getDb, passwordResets, rateLimits, sessions } from "./db";
import { env } from "./env";
import { HttpError } from "./http";

/**
 * The address the nearest trusted proxy saw. Entries further left in
 * x-forwarded-for are written by the client and cannot be trusted.
 */
export function clientIp(req: Request): string {
  const chain = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = chain[Math.max(0, chain.length - env.trustedProxyHops)] ?? "unknown";
  // One IPv6 customer usually holds a whole /64.
  return ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip;
}

/** Counts a use and throws once the limit for the window is passed. Stores only a keyed hash. */
export async function limit(name: string, who: string, max: number, windowSeconds: number) {
  const db = await getDb();
  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  // The bucket is part of the hash, so an address cannot be followed across days.
  const key = `${name}:${createHmac("sha256", env.rateLimitSecret).update(`${bucket}|${who}`).digest("base64url").slice(0, 24)}`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, bucket, count: 1, expiresAt: new Date((bucket + 1) * windowSeconds * 1000) })
    .onConflictDoUpdate({ target: [rateLimits.key, rateLimits.bucket], set: { count: sql`${rateLimits.count} + 1` } })
    .returning({ count: rateLimits.count });
  if (Math.random() < 0.01) await purgeExpired();
  if (row!.count > max) throw new HttpError(429, "rate_limited");
}

export const REPORT_RETENTION_DAYS = 90;

/** Deletes everything past its retention period. Also run daily by /api/cron/purge. */
export async function purgeExpired() {
  const db = await getDb();
  const now = new Date();
  await db.delete(rateLimits).where(lt(rateLimits.expiresAt, now));
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(passwordResets).where(lt(passwordResets.expiresAt, now));
  await db.delete(aiReports).where(lt(aiReports.createdAt, new Date(now.getTime() - REPORT_RETENTION_DAYS * 86_400_000)));
}
