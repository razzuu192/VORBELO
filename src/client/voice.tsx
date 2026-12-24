"use client";

import { AudioLines, Mic, Snail, Square, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getPhrase, type ConceptId } from "@/core/content";
import type { LangCode } from "@/core/languages";
import type { Transcript } from "@/server/voice/types";
import { Link } from "@/i18n/navigation";
import { useApp, useLanguageName, useListening } from "./app-context";
import { usePrefs } from "./store";
import { canSpeakOnDevice, onDeviceVoices, recognizeInBrowser, record, speakPhrase, speakText, stopSpeaking, useDeviceVoices, VoiceError, type MicError, type Recording } from "./voice-engine";

/** Whether this language can be heard here: through our server, or a voice on the device. */
export function useCanSpeak(lang: LangCode): boolean {
  const { caps } = useApp();
  const prefs = usePrefs();
  const onDevice = useSyncExternalStore(onDeviceVoices, () => canSpeakOnDevice(lang), () => false);
  return prefs.audio && (caps.voice || onDevice);
}

/** The same question for text that mixes several languages. */
export function useSpeakable(): (lang: LangCode) => boolean {
  const { caps } = useApp();
  const { audio } = usePrefs();
  const ready = useDeviceVoices();
  return (lang) => audio && (caps.voice || (ready && canSpeakOnDevice(lang)));
}

export function AudioNotice({ lang }: { lang: LangCode }) {
  const t = useTranslations("voice");
  const { caps } = useApp();
  const { audio } = usePrefs();
  const name = useLanguageName();
  const can = useCanSpeak(lang);
  const voices = useTranslations("voices");
  if (!audio) return null;
  return (
    <div className="audio-notice">
      {!caps.voice && <p className="hint">{can ? t("deviceVoice") : <>{t("noVoice", { language: name(lang) })} {voices("browser")}</>}</p>}
      {can && <Link className="btn small" href="/voices"><AudioLines aria-hidden />{voices("change")}</Link>}
    </div>
  );
}

/** Listen and listen-slowly buttons for a lesson phrase. */
export function PlayPhrase({ id, lang, big }: { id: ConceptId; lang: LangCode; big?: boolean }) {
  const t = useTranslations("voice");
  const { caps } = useApp();
  const can = useCanSpeak(lang);
  const [playing, setPlaying] = useState(false);
  if (!can) return null;
  const { text } = getPhrase(lang, id);
  const play = (slow: boolean) => {
    setPlaying(true);
    speakPhrase(id, lang, { slow, server: caps.voice }).catch(() => {}).finally(() => setPlaying(false));
  };
  return (
    <span className="play">
      <button type="button" className={big ? "icon-btn big" : "icon-btn"} data-active={playing} onClick={() => play(false)} aria-label={t("play", { text })}><Volume2 aria-hidden /></button>
      <button type="button" className="icon-btn" onClick={() => play(true)} aria-label={t("slow", { text })}><Snail aria-hidden /></button>
    </span>
  );
}

/** Reads a longer text, with a stop control. */
export function PlayText({ text, lang, label }: { text: string; lang: LangCode; label: string }) {
  const t = useTranslations("voice");
  const { caps } = useApp();
  const can = useCanSpeak(lang);
  const [playing, setPlaying] = useState(false);
  if (!can) return null;
  const toggle = () => {
    if (playing) return stopSpeaking();
    setPlaying(true);
    speakText(text, lang, { server: caps.voice }).catch(() => {}).finally(() => setPlaying(false));
  };
  return (
    <button type="button" className="btn small" onClick={toggle}>
      {playing ? <Square aria-hidden /> : <Volume2 aria-hidden />}
      {playing ? t("stop") : label}
    </button>
  );
}

/**
 * The only way the microphone is ever opened. Asks for age and consent first,
 * shows that it is recording, and stops at once when pressed again.
 */
export function MicButton({ lang, concept, onResult }: { lang: LangCode; concept?: ConceptId; onResult(result: Transcript): void }) {
  const t = useTranslations();
  const { requireMic } = useApp();
  const engine = useListening();
  const [state, setState] = useState<"idle" | "recording" | "processing">("idle");
  const [error, setError] = useState<MicError | null>(null);
  const [seconds, setSeconds] = useState(0);
  const recording = useRef<Recording | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; recording.current?.cancel(); };
  }, []);
  useEffect(() => {
    if (state !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [state]);

  if (!engine) return null;

  const finish = async (r: Recording) => {
    if (recording.current !== r) return;
    recording.current = null;
    setState("processing");
    try {
      const result = await r.finish();
      if (mounted.current) onResult(result);
    } catch (e) {
      if (mounted.current) setError(e instanceof VoiceError ? e.kind : "failed");
    }
    if (mounted.current) setState("idle");
  };

  const start = async () => {
    setError(null);
    if (!(await requireMic())) return;
    try {
      const r = engine === "azure" ? await record(lang, concept) : await recognizeInBrowser(lang);
      if (!mounted.current) return r.cancel();
      recording.current = r;
      setSeconds(0);
      setState("recording");
      void r.ended.then(() => finish(r));
    } catch (e) {
      setError(e instanceof VoiceError ? e.kind : "failed");
    }
  };

  const message = error && {
    denied: t("voice.denied"), noMic: t("voice.noMic"), noSpeech: t("voice.noSpeech"),
    failed: t("common.error"), rateLimited: t("common.rateLimited"),
  }[error];

  return (
    <div className="mic">
      <button
        type="button"
        className="mic-btn"
        data-state={state}
        disabled={state === "processing"}
        onClick={() => (state === "recording" && recording.current ? void finish(recording.current) : void start())}
        aria-label={state === "recording" ? t("voice.stop") : t("voice.record")}
      >
        {state === "recording" ? <Square aria-hidden /> : <Mic aria-hidden />}
      </button>
      <p role="status" className="mic-status">
        {state === "recording" && <><span className="rec-dot" aria-hidden />{t("voice.recording")}</>}
        {state === "processing" && t("voice.processing")}
        {message}
      </p>
      {state === "recording" && <span className="mic-time" aria-hidden>0:{String(seconds).padStart(2, "0")}</span>}
    </div>
  );
}
