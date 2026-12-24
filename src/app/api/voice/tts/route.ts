import { z } from "zod";
import { CONCEPT_IDS, getPhrase } from "@/core/content";
import { LANG_CODES, resolveVoice } from "@/core/languages";
import { pitchPercent, STYLE_IDS, STYLES } from "@/core/voices";
import { env } from "@/server/env";
import { HttpError, readJson, requireAdult, route } from "@/server/http";
import { clientIp, limit } from "@/server/rate-limit";
import { getVoice } from "@/server/voice";

const query = z.object({
  lang: z.enum(LANG_CODES),
  c: z.enum(CONCEPT_IDS),
  accent: z.string().max(10).optional(),
  slow: z.enum(["0", "1"]).default("0"),
  style: z.enum(STYLE_IDS).default("female"),
});

// Lesson audio never changes, so each clip is paid for once per server process
// and once per CDN, then served from cache.
const cache = new Map<string, ArrayBuffer>();
const MAX_CLIPS = 2000;

const mp3 = (audio: ArrayBuffer, cacheControl: string) =>
  new Response(audio, { headers: { "content-type": "audio/mpeg", "cache-control": cacheControl } });

/** Lesson phrases. Only known phrases can be requested. */
export const GET = route(async (req) => {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw new HttpError(400, "bad_request");
  const voice = getVoice();
  if (!voice) throw new HttpError(503, "not_configured");
  const { lang, c, accent, slow, style } = parsed.data;
  const v = resolveVoice(lang, accent, STYLES[style].gender);
  const key = `${v.voice}|${style}|${c}|${slow}`;
  let audio = cache.get(key);
  if (!audio) {
    await limit("tts-day", clientIp(req), env.voicePerDay, 86_400);
    audio = await voice.speak({ text: getPhrase(lang, c).text, locale: v.locale, voice: v.voice, slow: slow === "1", pitch: pitchPercent(style) });
    if (cache.size >= MAX_CLIPS) cache.delete(cache.keys().next().value!);
    cache.set(key, audio);
  }
  return mp3(audio, "public, max-age=2592000, immutable");
});

const body = z.object({
  lang: z.enum(LANG_CODES),
  text: z.string().trim().min(1).max(1200),
  accent: z.string().max(10).optional(),
  slow: z.boolean().default(false),
  style: z.enum(STYLE_IDS).default("female"),
});

/** AI replies read aloud. Never cached. */
export const POST = route(async (req) => {
  const voice = getVoice();
  if (!voice) throw new HttpError(503, "not_configured");
  requireAdult(req);
  const { lang, text, accent, slow, style } = await readJson(req, body);
  const ip = clientIp(req);
  await limit("speak-minute", ip, 15, 60);
  await limit("tts-day", ip, env.voicePerDay, 86_400);
  const v = resolveVoice(lang, accent, STYLES[style].gender);
  return mp3(await voice.speak({ text, locale: v.locale, voice: v.voice, slow, pitch: pitchPercent(style) }), "no-store");
});
