import "server-only";
import { env } from "./env";

export interface EmailProvider {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}

const resend = (key: string, from: string): EmailProvider => ({
  async send({ to, subject, text }) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`E-mail provider answered ${res.status}`);
  },
});

export function getEmail(): EmailProvider | null {
  if (env.emailProvider === "resend" && env.resendKey && env.emailFrom) return resend(env.resendKey, env.emailFrom);
  return null;
}
