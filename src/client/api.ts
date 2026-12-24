"use client";

import type { ErrorCode } from "@/server/http";
import { prefsStore } from "./store";

export class ApiError extends Error {
  constructor(readonly code: ErrorCode | "offline") { super(code); }
}

/** Calls our own API. Throws ApiError with a stable code the interface can translate. */
export async function api(path: string, init: Omit<RequestInit, "body"> & { body?: unknown } = {}): Promise<Response> {
  const { body, ...rest } = init;
  const headers = new Headers(rest.headers);
  if (prefsStore.get().age === "adult") headers.set("x-lingua-age", "16plus");
  const raw = body instanceof Uint8Array;
  if (body !== undefined && !raw) headers.set("content-type", "application/json");
  let res: Response;
  try {
    res = await fetch(path, { ...rest, headers, body: body === undefined ? undefined : raw ? (body as Uint8Array<ArrayBuffer>) : JSON.stringify(body) });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("offline");
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: ErrorCode } | null;
    throw new ApiError(data?.error ?? "server_error");
  }
  return res;
}

export function download(name: string, data: string) {
  const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
