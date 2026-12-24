"use client";

import { useSyncExternalStore } from "react";
import { getPhrase, type ConceptId } from "@/core/content";
import { getLanguage, resolveVoice, type LangCode } from "@/core/languages";
import { speechChunks } from "@/core/reply";
import { pickVoice, STYLE_IDS, voicesFor, type StyleId } from "@/core/voices";
import { encodeWav, MAX_SECONDS, SAMPLE_RATE } from "@/core/wav";
import type { Transcript } from "@/server/voice/types";
import { api, ApiError } from "./api";
import { prefsStore } from "./store";

/**
 * Vorbelo Voice Engine, browser side. Every lesson, exercise and chat uses these
 * functions; none of them talks to a speech company directly.
 */

// ---------------------------------------------------------------- Speaking

let stopCurrent: (() => void) | null = null;
/** Changes whenever speech is stopped, so a longer reading knows not to go on. */
let reading = 0;

export function stopSpeaking() {
  reading++;
  stopCurrent?.();
  stopCurrent = null;
}

// Whether a voice is being heard right now, so the character can move its mouth.
let speaking: object | null = null;
const speakingListeners = new Set<() => void>();
const setSpeaking = (now: object | null) => { speaking = now; speakingListeners.forEach((l) => l()); };
export const useSpeaking = () =>
  useSyncExternalStore((l) => { speakingListeners.add(l); return () => speakingListeners.delete(l); }, () => speaking !== null, () => false);

export const deviceVoices = (): SpeechSynthesisVoice[] => (typeof speechSynthesis === "undefined" ? [] : speechSynthesis.getVoices());

let turn = 0;
/** The style to speak with now. "mix" moves on with every phrase. */
function currentStyle(): StyleId {
  const { voice } = prefsStore.get();
  return voice === "mix" ? STYLE_IDS[turn++ * 5 % 6]! : voice;
}

export const canSpeakOnDevice = (lang: LangCode) => voicesFor(deviceVoices(), lang).length > 0;

export function onDeviceVoices(listener: () => void): () => void {
  if (typeof speechSynthesis === "undefined") return () => {};
  speechSynthesis.addEventListener("voiceschanged", listener);
  return () => speechSynthesis.removeEventListener("voiceschanged", listener);
}

/** True once the browser has loaded its list of voices. */
export const useDeviceVoices = () => useSyncExternalStore(onDeviceVoices, () => deviceVoices().length > 0, () => false);

function speakOnDevice(text: string, lang: LangCode, slow: boolean, offline = false): Promise<void> {
  const { accents, voices } = prefsStore.get();
  const own = voicesFor(deviceVoices(), lang).find((v) => v.voiceURI === voices[lang]);
  const picked = own ? { voice: own, pitch: 1 } : pickVoice(deviceVoices(), lang, resolveVoice(lang, accents[lang]).locale, currentStyle(), offline);
  if (!picked) return Promise.reject(new Error("no_voice"));
  return new Promise((resolve, reject) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = picked.voice;
    u.lang = picked.voice.lang;
    u.pitch = picked.pitch;
    u.rate = slow ? 0.6 : 0.95;
    // Online voices sometimes never answer. Then say so instead of staying silent.
    const waiting = setTimeout(() => { speechSynthesis.cancel(); reject(new Error("silent")); }, 8000);
    const silent = () => { clearTimeout(waiting); if (speaking === u) setSpeaking(null); };
    u.onstart = () => { clearTimeout(waiting); setSpeaking(u); };
    u.onend = () => { silent(); resolve(); };
    u.onerror = (e) => (silent(), e.error === "interrupted" || e.error === "canceled" ? resolve() : reject(new Error(e.error)));
    stopCurrent = () => speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

function playUrl(url: string, revoke = false): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.onplaying = () => setSpeaking(audio);
    const finish = (error?: unknown) => {
      if (speaking === audio) setSpeaking(null);
      if (revoke) URL.revokeObjectURL(url);
      if (error) reject(error); else resolve();
    };
    audio.onended = () => finish();
    audio.onerror = () => finish(new Error("audio"));
    stopCurrent = () => { audio.onerror = null; audio.pause(); finish(); };
    audio.play().catch(finish);
  });
}

/** Says a lesson phrase. Resolves when it ends or is stopped. */
export async function speakPhrase(id: ConceptId, lang: LangCode, { slow = false, server = false } = {}): Promise<void> {
  stopSpeaking();
  if (server) {
    const query = new URLSearchParams({ lang, c: id, slow: slow ? "1" : "0", style: currentStyle(), accent: resolveVoice(lang, prefsStore.get().accents[lang]).locale });
    return playUrl(`/api/voice/tts?${query}`);
  }
  return speakOnDevice(getPhrase(lang, id).text, lang, slow);
}

/** Reads any text, such as an explanation. */
export async function speakText(text: string, lang: LangCode, options: { slow?: boolean; server?: boolean } = {}): Promise<void> {
  stopSpeaking();
  return say(text, lang, options);
}

/** Reads text in several languages, each with its own voice. Fails only if nothing could be heard. */
export async function speakParts(parts: readonly { text: string; lang: LangCode; offline?: boolean }[], server: boolean): Promise<void> {
  stopSpeaking();
  const mine = reading;
  let heard = false, failure: unknown;
  for (const { text, lang, offline } of parts) {
    try {
      for (const chunk of speechChunks(text, server ? 1000 : 180)) {
        if (reading !== mine) return;
        await say(chunk, lang, { server, offline });
        heard = true;
      }
    } catch (error) { failure = error; }
  }
  if (failure && !heard) throw failure;
}

async function say(text: string, lang: LangCode, { slow = false, server = false, offline = true }: { slow?: boolean; server?: boolean; offline?: boolean }): Promise<void> {
  if (server && prefsStore.get().age === "adult") {
    let cancelled = false;
    stopCurrent = () => { cancelled = true; };
    const res = await api("/api/voice/tts", { method: "POST", body: { lang, text: text.slice(0, 1200), slow, style: currentStyle(), accent: prefsStore.get().accents[lang] } });
    const blob = await res.blob();
    if (cancelled) return;
    return playUrl(URL.createObjectURL(blob), true);
  }
  return speakOnDevice(text, lang, slow, offline);
}

// --------------------------------------------------------------- Listening

export type MicError = "denied" | "noMic" | "noSpeech" | "failed" | "rateLimited";
export class VoiceError extends Error {
  constructor(readonly kind: MicError) { super(kind); }
}

export interface Recording {
  /** Ends the recording and returns what was said. */
  finish(): Promise<Transcript>;
  /** Ends the recording and throws the audio away. */
  cancel(): void;
  /** Resolves when the time limit is reached or the browser ends it. */
  ended: Promise<void>;
}

async function toWav(blob: Blob): Promise<Uint8Array<ArrayBuffer>> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const seconds = Math.min(decoded.duration, MAX_SECONDS);
    const offline = new OfflineAudioContext(1, Math.max(1, Math.floor(seconds * SAMPLE_RATE)), SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    return encodeWav((await offline.startRendering()).getChannelData(0));
  } finally {
    void context.close();
  }
}

/** Opens the microphone. Called only from a button press, never on page load. */
export async function record(lang: LangCode, concept?: ConceptId): Promise<Recording> {
  stopSpeaking();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : "";
    throw new VoiceError(name === "NotFoundError" || name === "OverconstrainedError" || !navigator.mediaDevices ? "noMic" : "denied");
  }
  const release = () => stream.getTracks().forEach((t) => t.stop());
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise<void>((resolve) => { recorder.onstop = () => { release(); resolve(); }; });
  recorder.start();
  const timer = setTimeout(() => recorder.state !== "inactive" && recorder.stop(), MAX_SECONDS * 1000);
  const stop = () => { clearTimeout(timer); if (recorder.state !== "inactive") recorder.stop(); };

  return {
    ended: stopped,
    cancel: () => { stop(); chunks.length = 0; },
    async finish() {
      stop();
      await stopped;
      const wav = await toWav(new Blob(chunks, { type: recorder.mimeType })).catch(() => { throw new VoiceError("noSpeech"); });
      const query = new URLSearchParams({ lang, accent: resolveVoice(lang, prefsStore.get().accents[lang]).locale });
      if (concept) query.set("c", concept);
      try {
        const res = await api(`/api/voice/listen?${query}`, { method: "POST", body: wav, headers: { "content-type": "audio/wav" } });
        return (await res.json()) as Transcript;
      } catch (error) {
        const code = error instanceof ApiError ? error.code : "";
        // The server refuses clips shorter than 0.1 s, which hold no speech.
        throw new VoiceError(code === "no_speech" || code === "bad_request" ? "noSpeech" : code === "rate_limited" ? "rateLimited" : "failed");
      }
    },
  };
}

// The Web Speech API is not in TypeScript's DOM library.
interface BrowserRecognizer {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}

function recognizerClass(): (new () => BrowserRecognizer) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, new () => BrowserRecognizer>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const browserCanRecognize = () => recognizerClass() !== undefined;

/** Uses the browser's own recogniser. Gives text only, never a pronunciation score. */
export async function recognizeInBrowser(lang: LangCode): Promise<Recording> {
  stopSpeaking();
  const Recognizer = recognizerClass();
  if (!Recognizer) throw new VoiceError("failed");
  const r = new Recognizer();
  r.lang = resolveVoice(lang, prefsStore.get().accents[lang]).locale;
  r.interimResults = false;
  r.maxAlternatives = 1;
  let text = "";
  let failure: MicError | null = null;
  r.onresult = (e) => { text = Array.from(e.results, (alt) => alt[0]?.transcript ?? "").join(" "); };
  r.onerror = (e) => {
    failure = e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied" : e.error === "audio-capture" ? "noMic" : e.error === "no-speech" ? "noSpeech" : "failed";
  };
  const ended = new Promise<void>((resolve) => { r.onend = () => resolve(); });
  r.start();
  return {
    ended,
    cancel: () => r.abort(),
    async finish() {
      r.stop();
      await ended;
      if (text.trim()) return { text };
      throw new VoiceError(failure ?? "noSpeech");
    },
  };
}

export const directionOf = (lang: LangCode) => getLanguage(lang).dir;
