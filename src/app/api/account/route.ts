import { eq } from "drizzle-orm";
import { z } from "zod";
import { checkNewPassword, cleanEmail, credentials } from "@/server/account-rules";
import { checkCredentials, clearCookie, endOtherSessions, requireUser, startSession } from "@/server/auth";
import { getDb, users } from "@/server/db";
import { HttpError, json, readJson, requireAdult, route } from "@/server/http";
import { hashPassword } from "@/server/password";
import { clientIp, limit } from "@/server/rate-limit";

/** Create an account. */
export const POST = route(async (req) => {
  requireAdult(req);
  const body = await readJson(req, credentials);
  const email = cleanEmail(body.email);
  checkNewPassword(body.password, email);
  await limit("register", clientIp(req), 10, 86_400);
  const passwordHash = await hashPassword(body.password);
  const db = await getDb();
  const [user] = await db.insert(users).values({ email, passwordHash }).onConflictDoNothing().returning({ id: users.id });
  if (!user) throw new HttpError(409, "email_taken");
  await startSession(user.id);
  return json({ id: user.id, email }, 201);
});

const patch = z.object({
  password: z.string().max(200),
  newPassword: z.string().max(200).optional(),
  newEmail: z.string().max(254).optional(),
});

/** Change e-mail address or password. Both need the current password. */
export const PATCH = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, patch);
  await limit("credentials", user.id, 10, 3600);
  await checkCredentials(user.email, body.password);
  const db = await getDb();
  if (body.newEmail) {
    const email = cleanEmail(body.newEmail);
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (taken && taken.id !== user.id) throw new HttpError(409, "email_taken");
    await db.update(users).set({ email }).where(eq(users.id, user.id));
    return json({ email });
  }
  if (!body.newPassword) throw new HttpError(400, "bad_request");
  checkNewPassword(body.newPassword, user.email);
  await db.update(users).set({ passwordHash: await hashPassword(body.newPassword) }).where(eq(users.id, user.id));
  await endOtherSessions(user);
  return json({ email: user.email });
});

/** Deletes the account. Sessions, progress and reset links go with it (ON DELETE CASCADE). */
export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { password } = await readJson(req, z.object({ password: z.string().max(200) }));
  await limit("credentials", user.id, 10, 3600);
  await checkCredentials(user.email, password);
  const db = await getDb();
  await db.delete(users).where(eq(users.id, user.id));
  await clearCookie();
  return json({ deleted: true });
});
