import "server-only";
import { z } from "zod";
import { HttpError } from "./http";
import { isCommonPassword } from "./password";

export const credentials = z.object({ email: z.string().max(254), password: z.string().max(200) });

export function cleanEmail(raw: string): string {
  const parsed = z.email().max(254).safeParse(raw.trim().toLowerCase());
  if (!parsed.success) throw new HttpError(400, "bad_email");
  return parsed.data;
}

export function checkNewPassword(password: string, email: string) {
  if ([...password].length < 12) throw new HttpError(400, "bad_password");
  if (isCommonPassword(password, email)) throw new HttpError(400, "common_password");
}
