import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb, sessions, users } from "./db";
import { env } from "./env";
import { HttpError } from "./http";
import { hashPassword, verifyPassword } from "./password";

const SESSION_DAYS = 30;
const secure = () => env.appUrl.protocol === "https:";
// The __Host- prefix makes browsers refuse the cookie from any other host or path.
const cookieName = () => (secure() ? "__Host-lingua" : "lingua_session");

export const newToken = () => randomBytes(32).toString("base64url");
/** Only hashes are stored, so a leaked database holds no usable tokens. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");

export interface SessionUser { id: string; email: string; tokenHash: string }

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(cookieName())?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
  const db = await getDb();
  const [row] = await db
    .select({ id: users.id, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())));
  return row ? { ...row, tokenHash } : null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "unauthorized");
  return user;
}

export async function startSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const db = await getDb();
  await db.insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt });
  (await cookies()).set(cookieName(), token, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", expires: expiresAt });
}

export async function clearCookie() {
  (await cookies()).set(cookieName(), "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 0 });
}

export async function endOtherSessions(user: SessionUser) {
  const db = await getDb();
  await db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.tokenHash, user.tokenHash)));
}

let decoy: Promise<string> | undefined;

/** Takes the same time whether or not the account exists. */
export async function checkCredentials(email: string, password: string): Promise<string> {
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email));
  decoy ??= hashPassword(newToken());
  const ok = await verifyPassword(password, user?.passwordHash ?? (await decoy));
  if (!user || !ok) throw new HttpError(401, "bad_login");
  return user.id;
}
