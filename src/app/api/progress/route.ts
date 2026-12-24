import { eq } from "drizzle-orm";
import { merge, progressSchema } from "@/core/progress";
import { requireUser } from "@/server/auth";
import { getDb, progress } from "@/server/db";
import { json, readJson, route } from "@/server/http";
import { limit } from "@/server/rate-limit";

/** Merges this device's progress into the account and returns the result. */
export const PUT = route(async (req) => {
  const user = await requireUser();
  const mine = await readJson(req, progressSchema, 1_000_000);
  await limit("sync", user.id, 600, 3600);
  const db = await getDb();
  const merged = await db.transaction(async (tx) => {
    // Make sure a row exists, then lock it, so two devices cannot overwrite each other.
    await tx.insert(progress).values({ userId: user.id, data: mine }).onConflictDoNothing();
    const [row] = await tx.select({ data: progress.data }).from(progress).where(eq(progress.userId, user.id)).for("update");
    const data = merge(row!.data, mine);
    await tx.update(progress).set({ data, updatedAt: new Date() }).where(eq(progress.userId, user.id));
    return data;
  });
  return json(merged);
});
