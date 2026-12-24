import { eq } from "drizzle-orm";
import { requireUser } from "@/server/auth";
import { getDb, progress, sessions, users } from "@/server/db";
import { route } from "@/server/http";

/** Everything stored about the signed-in person, except the password hash and session tokens. */
export const GET = route(async () => {
  const user = await requireUser();
  const db = await getDb();
  const [account] = await db.select({ email: users.email, createdAt: users.createdAt }).from(users).where(eq(users.id, user.id));
  const active = await db.select({ createdAt: sessions.createdAt, expiresAt: sessions.expiresAt }).from(sessions).where(eq(sessions.userId, user.id));
  const [saved] = await db.select({ data: progress.data, updatedAt: progress.updatedAt }).from(progress).where(eq(progress.userId, user.id));
  const data = { exportedAt: new Date(), account, sessions: active, progress: saved?.data ?? null, progressUpdatedAt: saved?.updatedAt ?? null };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="vorbelo-account.json"',
      "cache-control": "no-store",
    },
  });
});
