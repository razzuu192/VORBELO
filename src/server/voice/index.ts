import "server-only";
import { env } from "../env";
import { AzureVoice } from "./azure";
import type { VoiceProvider } from "./types";

export { isRecording, MAX_WAV_BYTES } from "./wav";

export function getVoice(): VoiceProvider | null {
  if (env.voiceProvider === "azure" && env.azureKey) return new AzureVoice(env.azureKey, env.azureRegion);
  return null;
}
