import { z } from "zod";
import { CONCEPT_IDS, getPhrase } from "@/core/content";
import { LANG_CODES, resolveVoice } from "@/core/languages";
import { env } from "@/server/env";
import { HttpError, json, readBytes, requireAdult, route } from "@/server/http";
import { clientIp, limit } from "@/server/rate-limit";
import { getVoice, isRecording, MAX_WAV_BYTES } from "@/server/voice";

const query = z.object({ lang: z.enum(LANG_CODES), c: z.enum(CONCEPT_IDS).optional(), accent: z.string().max(10).optional() });

/** The recording is forwarded from memory and never written to disk, database or log. */
export const POST = route(async (req) => {
  const voice = getVoice();
  if (!voice) throw new HttpError(503, "not_configured");
  requireAdult(req);
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success || req.headers.get("content-type") !== "audio/wav") throw new HttpError(400, "bad_request");
  const ip = clientIp(req);
  await limit("listen-minute", ip, 20, 60);
  await limit("listen-day", ip, env.voicePerDay, 86_400);
  const wav = await readBytes(req, MAX_WAV_BYTES);
  if (!isRecording(wav)) throw new HttpError(400, "bad_request");
  const { lang, c, accent } = parsed.data;
  const result = await voice.listen({ wav, locale: resolveVoice(lang, accent).locale, reference: c && getPhrase(lang, c).text });
  if (!result) throw new HttpError(422, "no_speech");
  return json(result);
});
