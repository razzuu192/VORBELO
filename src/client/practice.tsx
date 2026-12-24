"use client";

import { Headphones, MessagesSquare, Mic, RotateCcw, Shuffle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CHAPTERS, LESSONS, type ChapterId } from "@/core/content";
import { buildExercises, rng, shuffle, type Exercise } from "@/core/exercises";
import type { LangCode } from "@/core/languages";
import { dueWords, knownWords } from "@/core/progress";
import { PRACTICE_BONUS } from "@/core/rewards";
import { Link } from "@/i18n/navigation";
import { useApp, useListening } from "./app-context";
import { Player, type PlayerResult } from "./player";
import { LevelStrip, RunResult } from "./rewards";
import { progressStore, useHydrated, useProgress } from "./store";
import { AudioNotice, useCanSpeak } from "./voice";

export const MODES = ["review", "mixed", "listening", "speaking"] as const;
export type Mode = (typeof MODES)[number];

export function PracticeIndex() {
  const t = useTranslations("practice");
  const v = useTranslations("voice");
  const ai = useTranslations("ai");
  const common = useTranslations("common");
  const nav = useTranslations("nav");
  const hydrated = useHydrated();
  const progress = useProgress();
  const { caps } = useApp();
  const speech = useListening();
  // Read once per visit: the count does not need to tick.
  const [now] = useState(() => Date.now());
  const lang = progress.course.lang;
  if (!hydrated) return <p className="loading" role="status">{common("loading")}</p>;
  const known = lang ? knownWords(progress, lang).length : 0;
  if (!lang || known === 0) {
    return <><h1>{t("title")}</h1><p>{t("empty")}</p><Link className="btn primary" href="/learn">{nav("learn")}</Link></>;
  }
  const due = dueWords(progress, lang, now).length;
  return (
    <>
      <h1>{t("title")}</h1>
      <LevelStrip />
      <AudioNotice lang={lang} />
      <ul className="modes">
        <li className="wide"><Link href="/practice/review"><RotateCcw aria-hidden /><strong>{t("review")}</strong><span>{t("reviewHint")}</span><span className="tag">{t("due", { count: due })}</span></Link></li>
        <li><Link href="/practice/mixed"><Shuffle aria-hidden /><strong>{t("mixed")}</strong><span>{t("mixedHint")}</span></Link></li>
        <PracticeAudio lang={lang} />
        <li>{speech
          ? <Link href="/practice/speaking"><Mic aria-hidden /><strong>{t("speaking")}</strong><span>{t("speakingHint")}</span></Link>
          : <div className="off"><Mic aria-hidden /><strong>{t("speaking")}</strong><span>{v("unavailable")}</span></div>}</li>
        <li>{caps.ai
          ? <Link href="/ai"><MessagesSquare aria-hidden /><strong>{t("conversation")}</strong><span>{t("conversationHint")}</span></Link>
          : <div className="off"><MessagesSquare aria-hidden /><strong>{t("conversation")}</strong><span>{ai("notConfigured")}</span></div>}</li>
      </ul>
    </>
  );
}

function PracticeAudio({ lang }: { lang: LangCode }) {
  const t = useTranslations("practice");
  if (!useCanSpeak(lang)) return null;
  return <li><Link href="/practice/listening"><Headphones aria-hidden /><strong>{t("listening")}</strong><span>{t("listeningHint")}</span></Link></li>;
}

/** A practice session, or a chapter check when given a chapter. */
export function PracticeRun(props: { mode: Mode | "check"; target?: LangCode; chapter?: ChapterId }) {
  const common = useTranslations("common");
  const hydrated = useHydrated();
  const { course } = useProgress();
  const target = props.target ?? course.lang;
  if (!hydrated) return <p className="loading" role="status">{common("loading")}</p>;
  if (!target) return <PracticeIndex />;
  return <Session key={target} mode={props.mode} target={target} chapter={props.chapter} />;
}

function Session({ mode, target, chapter }: { mode: Mode | "check"; target: LangCode; chapter?: ChapterId }) {
  const t = useTranslations("practice");
  const learn = useTranslations("learn");
  const chapters = useTranslations("chapters");
  const lesson = useTranslations("lesson");
  const ui = useLocale();
  const audio = useCanSpeak(target);
  const [result, setResult] = useState<PlayerResult | null>(null);
  const [exercises] = useState<Exercise[]>(() => {
    const now = Date.now();
    const random = rng(now);
    const progress = progressStore.get();
    const known = knownWords(progress, target);
    if (mode === "check") return buildExercises(target, ui, CHAPTERS.find((c) => c.id === chapter)!.lessons.flatMap((l) => l.concepts), now, { audio, speech: false });
    if (mode === "review") return buildExercises(target, ui, dueWords(progress, target, now).slice(0, 12), now, { audio, speech: false });
    if (mode === "mixed") return buildExercises(target, ui, shuffle(known, random).slice(0, 16), now, { audio, speech: false });
    const pool = shuffle(known.length ? known : LESSONS[0]!.concepts, random).slice(0, 8);
    if (mode === "speaking") return pool.map((concept) => ({ type: "speak" as const, concept }));
    return pool.flatMap((c) => buildExercises(target, ui, [c], now, { audio: true, speech: false }).filter((e) => e.type === "listen"));
  });
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (result) heading.current?.focus(); }, [result]);

  const back = mode === "check"
    ? <Link className="btn" href={`/learn/${target}`}>{lesson("backToCourse")}</Link>
    : <Link className="btn" href="/practice">{t("toPractice")}</Link>;
  const title = mode === "check" ? `${learn("assessment")}: ${chapters(chapter!)}` : t(mode);

  if (exercises.length === 0) return <><h1>{title}</h1><p>{t("due", { count: 0 })}</p>{back}</>;
  if (result) {
    return (
      <section className="finished">
        <h1 ref={heading} tabIndex={-1}>{t("finished")}</h1>
        <RunResult result={result} scored={mode !== "speaking"} />
        {back}
      </section>
    );
  }
  return <><h1 className="run-title">{title}</h1><Player target={target} exercises={exercises} bonus={PRACTICE_BONUS} onDone={setResult} /></>;
}
