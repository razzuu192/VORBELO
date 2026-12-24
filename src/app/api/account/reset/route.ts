import { and, eq, gt } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { LANG_CODES } from "@/core/languages";
import { checkNewPassword } from "@/server/account-rules";
import { hashToken, newToken } from "@/server/auth";
import { getDb, passwordResets, sessions, users } from "@/server/db";
import { getEmail } from "@/server/email";
import { env } from "@/server/env";
import { describe, HttpError, json, readJson, route } from "@/server/http";
import { accountTexts } from "@/server/messages";
import { hashPassword } from "@/server/password";
import { clientIp, limit } from "@/server/rate-limit";

/** Ask for a reset link. The answer is the same whether or not the account exists. */
export const POST = route(async (req) => {
  const mail = getEmail();
  if (!mail) throw new HttpError(503, "not_configured");
  const { email, locale } = await readJson(req, z.object({ email: z.string().max(254), locale: z.enum(LANG_CODES) }));
  const address = email.trim().toLowerCase();
  await limit("reset-ip", clientIp(req), 10, 3600);
  await limit("reset-email", address, 3, 3600);
  // After the response, so timing does not reveal whether the account exists.
  after(async () => {
    try {
      const db = await getDb();
      const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, address));
      if (!user) return;
      const token = newToken();
      await db.delete(passwordResets).where(eq(passwordResets.userId, user.id));
      await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 60_000) });
      const t = await accountTexts(locale);
      // In the fragment, so the token never reaches server logs or Referer headers.
      const link = `${env.appUrl.origin}/${locale}/account#reset=${token}`;
      await mail.send({ to: address, subject: `Vorbelo: ${t("resetTitle")}`, text: `${t("resetTitle")}:\n${link}` });
    } catch (error) {
      console.error("[lingua] reset e-mail failed", describe(error));
    }
  });
  return json({ ok: true });
});

/** Use a reset link. It works once and signs out every device. */
export const PUT = route(async (req) => {
  const { token, password } = await readJson(req, z.object({ token: z.string().max(100), password: z.string().max(200) }));
  await limit("reset-use", clientIp(req), 20, 3600);
  const db = await getDb();
  const valid = and(eq(passwordResets.tokenHash, hashToken(token)), gt(passwordResets.expiresAt, new Date()));
  const [found] = await db
    .select({ userId: users.id, email: users.email })
    .from(passwordResets)
    .innerJoin(users, eq(users.id, passwordResets.userId))
    .where(valid);
  if (!found) throw new HttpError(400, "link_expired");
  checkNewPassword(password, found.email);
  const passwordHash = await hashPassword(password);
  await db.transaction(async (tx) => {
    const used = await tx.delete(passwordResets).where(valid).returning({ userId: passwordResets.userId });
    if (!used.length) throw new HttpError(400, "link_expired");
    await tx.update(users).set({ passwordHash }).where(eq(users.id, found.userId));
    await tx.delete(sessions).where(eq(sessions.userId, found.userId));
  });
  return json({ ok: true });
});
