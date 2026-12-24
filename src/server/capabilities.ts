import "server-only";
import { getAi } from "./ai";
import { getEmail } from "./email";
import { env } from "./env";
import { getVoice } from "./voice";

/** What this installation can really do. The interface shows only this. */
export function getCapabilities() {
  return {
    ai: getAi()?.company ?? null,
    voice: getVoice() !== null,
    browserRecognition: env.allowBrowserRecognition,
    email: getEmail() !== null,
    contactEmail: env.legal.contact ?? null,
  };
}
export type Capabilities = ReturnType<typeof getCapabilities>;
