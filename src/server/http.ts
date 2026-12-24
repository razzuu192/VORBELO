import "server-only";
import type { z } from "zod";
import { env, isProduction } from "./env";

export type ErrorCode =
  | "bad_request" | "forbidden" | "unauthorized" | "rate_limited" | "not_configured" | "budget_reached"
  | "age_required" | "email_taken" | "bad_login" | "bad_email" | "bad_password" | "common_password"
  | "link_expired" | "no_speech" | "server_error";

export class HttpError extends Error {
  constructor(readonly status: number, readonly code: ErrorCode) { super(code); }
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

/** Rejects cross-site requests. Session cookies are SameSite=Lax as well. */
function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin === env.appUrl.origin) return;
  if (!isProduction && origin && URL.canParse(origin) && new URL(origin).host === req.headers.get("host")) return;
  throw new HttpError(403, "forbidden");
}

/** Wraps a route: origin check on writes, and no internal details in errors. */
export function route(handler: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") checkOrigin(req);
      return await handler(req);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.code }, error.status);
      // The error's kind only: request bodies and personal data never reach the log.
      console.error("[lingua]", req.method, new URL(req.url).pathname, describe(error));
      return json({ error: "server_error" satisfies ErrorCode }, 500);
    }
  };
}

/** Database errors quote the failing query and its values, so they are reduced to a code. */
export function describe(error: unknown): string {
  if (!(error instanceof Error)) return "unknown error";
  const code = (error as { code?: unknown }).code ?? (error.cause as { code?: unknown } | undefined)?.code;
  if (code !== undefined || error.message.startsWith("Failed query")) return `${error.name} ${String(code ?? "query failed")}`;
  return `${error.name}: ${error.message}`;
}

export async function readBytes(req: Request, max: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = req.body?.getReader();
  if (!reader) throw new HttpError(400, "bad_request");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, "bad_request");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.byteLength; }
  return out;
}

export async function readJson<T extends z.ZodType>(req: Request, schema: T, max = 64_000): Promise<z.output<T>> {
  if (!req.headers.get("content-type")?.startsWith("application/json")) throw new HttpError(415, "bad_request");
  const text = new TextDecoder().decode(await readBytes(req, max));
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new HttpError(400, "bad_request"); }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new HttpError(400, "bad_request");
  return parsed.data;
}

/** AI, microphone and accounts are for people who say they are 16 or older. */
export function requireAdult(req: Request) {
  if (req.headers.get("x-lingua-age") !== "16plus") throw new HttpError(403, "age_required");
}
