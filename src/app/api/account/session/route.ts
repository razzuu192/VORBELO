import { eq } from "drizzle-orm";
import { credentials } from "@/server/account-rules";
import { checkCredentials, clearCookie, currentUser, endOtherSessions, requireUser, startSession } from "@/server/auth";
import { getDb, sessions } from "@/server/db";
import { json, readJson, route } from "@/server/http";
import { clientIp, limit } from "@/server/rate-limit";

/** Sign in. */
export const POST = route(async (req) => {
  const { email, password } = await readJson(req, credentials);
  const address = email.trim().toLowerCase();
  await limit("login-ip", clientIp(req), 30, 900);
  await limit("login-email", address, 10, 900);
  const id = await checkCredentials(address, password);
  await startSession(id);
  return json({ id, email: address });
});

/** Sign out here, or with ?others=1 everywhere else. */
export const DELETE = route(async (req) => {
  if (new URL(req.url).searchParams.get("others") === "1") {
    await endOtherSessions(await requireUser());
    return json({ ok: true });
  }
  const user = await currentUser();
  if (user) await (await getDb()).delete(sessions).where(eq(sessions.tokenHash, user.tokenHash));
  await clearCookie();
  return json({ ok: true });
});
