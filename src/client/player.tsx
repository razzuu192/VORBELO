"use client";

import { Check, CircleAlert, Undo2, Zap } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { getPhrase, PICTURES } from "@/core/content";
import { checkAnswer, isGraded, score, type Exercise, type Verdict } from "@/core/exercises";
import type { LangCode } from "@/core/languages";
import { reviewWord, totalXp } from "@/core/progress";
import { activeBoost, answerGain, COINS_LEVEL, levelOf, rewardAnswer, rewardFinish, type Bonus } from "@/core/rewards";
import type { Transcript } from "@/server/voice/types";
import { useApp, useLanguageName, useListening } from "./app-context";
import { Mascot, Picture } from "./playful";
import { deviceId, progressStore, useProgress } from "./store";
import { Bar, T } from "./ui";
import { MicButton, PlayPhrase } from "./voice";
import { speakPhrase, stopSpeaking } from "./voice-engine";

export interface PlayerResult { score: number; xp: number; coins: number; newLevel: number | null }

const currentLevel = () => levelOf(totalXp(progressStore.get())).level;

/** Runs a list of exercises. Mistakes come back once at the end and never cost anything. */
export function Player({ target, exercises, bonus, onDone, onAsk }: { target: LangCode; exercises: Exercise[]; bonus: Bonus; onDone(r: PlayerResult): void; onAsk?(text: string): void }) {
  const t = useTranslations("lesson");
  const r = useTranslations("rewards");
  const boost = activeBoost(useProgress());
  const [startLevel] = useState(currentLevel);
  const [gain, setGain] = useState<Bonus | null>(null);
  const [queue, setQueue] = useState(exercises);
  const [index, setIndex] = useState(0);
  const firstTry = useRef<boolean[]>([]);
  const earned = useRef<Bonus>({ xp: 0, coins: 0 });
  const exercise = queue[index]!;
  const isRepeat = index >= exercises.length;

  const settle = (right: boolean) => {
    if (!isGraded(exercise)) return;
    const now = Date.now();
    const worth = answerGain(progressStore.get());
    setGain(right ? worth : null);
    progressStore.set((p) => {
      const next = isRepeat ? p : reviewWord(p, target, exercise.concept, right, now);
      return right ? rewardAnswer(next, deviceId(), now) : next;
    });
    if (right) earned.current = { xp: earned.current.xp + worth.xp, coins: earned.current.coins + worth.coins };
    if (!isRepeat) {
      firstTry.current.push(right);
      if (!right) setQueue((q) => [...q, exercise]);
    }
  };
  const next = () => {
    stopSpeaking();
    if (index + 1 < queue.length) { setIndex(index + 1); return; }
    progressStore.set((p) => rewardFinish(p, deviceId(), bonus, Date.now()));
    const level = currentLevel();
    onDone({
      score: score(firstTry.current),
      xp: earned.current.xp + bonus.xp,
      coins: earned.current.coins + bonus.coins + (level - startLevel) * COINS_LEVEL,
      newLevel: level > startLevel ? level : null,
    });
  };

  const label = t("exercise", { n: index + 1, total: queue.length });
  return (
    <section className="player" aria-label={label}>
      <div className="player-top"><Bar value={index} max={queue.length} label={label} /><span className="hint">{label}</span>
        {boost && <span className="boost-on"><Zap aria-hidden />{r("boost", { times: boost.times })} · {r("left", { count: boost.left })}</span>}
      </div>
      <Step key={index} target={target} exercise={exercise} canRepeat={!isRepeat} gain={gain} onSettle={settle} onNext={next} onAsk={onAsk} />
    </section>
  );
}

function Step({ target, exercise, canRepeat, gain, onSettle, onNext, onAsk }: { target: LangCode; exercise: Exercise; canRepeat: boolean; gain: Bonus | null; onSettle(right: boolean): void; onNext(): void; onAsk?(text: string): void }) {
  const t = useTranslations("lesson");
  const ai = useTranslations("ai");
  const rewards = useTranslations("rewards");
  const ui = useLocale();
  const name = useLanguageName();
  const { caps } = useApp();
  const phrase = useMemo(() => getPhrase(target, exercise.concept), [target, exercise.concept]);
  const meaning = getPhrase(ui, exercise.concept).text;
  const [choice, setChoice] = useState<string | null>(null);
  const [placed, setPlaced] = useState<number[]>([]);
  const [typed, setTyped] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const go = useRef<HTMLButtonElement>(null);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (verdict) go.current?.focus(); }, [verdict]);
  useEffect(() => {
    if (exercise.type === "listen") speakPhrase(exercise.concept, target, { server: caps.voice }).catch(() => {});
  }, [exercise, target, caps.voice]);

  if (exercise.type === "speak") return <SpeakStep target={target} exercise={exercise} onNext={onNext} />;

  const title = {
    meaning: t("meaning"), listen: t("listen"), build: t("build"), gap: t("gap"), write: t("write", { language: name(target) }),
  }[exercise.type];

  const built = exercise.type === "build" ? placed.map((i) => exercise.tiles[i]!).join(" ") : "";
  const answer = exercise.type === "build" ? built : exercise.type === "write" ? typed : (choice ?? "");
  const ready = exercise.type === "build" ? placed.length === exercise.tiles.length : answer.trim() !== "";
  const done = verdict !== null;

  const check = () => {
    if (done || !ready) return;
    let v: Verdict;
    if (exercise.type === "meaning" || exercise.type === "listen") v = choice === exercise.concept ? "correct" : "wrong";
    else if (exercise.type === "gap") v = choice === phrase.tokens[exercise.index] ? "correct" : "wrong";
    else v = checkAnswer(answer, phrase, target);
    setVerdict(v);
    onSettle(v !== "wrong");
  };

  const given = exercise.type === "meaning" ? choice && getPhrase(ui, choice as typeof exercise.concept).text
    : exercise.type === "listen" ? choice && getPhrase(target, choice as typeof exercise.concept).text : answer;
  const solution = exercise.type === "meaning" ? meaning : exercise.type === "gap" ? phrase.tokens[exercise.index]! : phrase.text;

  // Pictures on some options only would single those out.
  const pictured = exercise.type === "meaning" && exercise.options.every((o) => PICTURES[o]);

  const option = (value: string, label: string, lang: LangCode, picture?: string) => (
    <li key={value}>
      <button
        type="button"
        className="option"
        aria-pressed={choice === value}
        disabled={done}
        data-right={done && value === (exercise.type === "gap" ? phrase.tokens[exercise.index] : exercise.concept)}
        data-wrong={done && choice === value && verdict === "wrong"}
        onClick={() => setChoice(value)}
      ><Picture of={picture} /><T lang={lang}>{label}</T></button>
    </li>
  );

  return (
    <form className="step" onSubmit={(e) => { e.preventDefault(); check(); }}>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>

      {exercise.type === "meaning" && (
        <>
          <p className="prompt"><T lang={target}>{phrase.text}</T><PlayPhrase id={exercise.concept} lang={target} /></p>
          {phrase.reading && <p className="reading" dir="ltr">{phrase.reading}</p>}
          <ul className="options">{exercise.options.map((o) => option(o, getPhrase(ui, o).text, ui, pictured ? PICTURES[o] : undefined))}</ul>
        </>
      )}
      {exercise.type === "listen" && (
        <>
          <p className="prompt"><PlayPhrase id={exercise.concept} lang={target} big /></p>
          <ul className="options">{exercise.options.map((o) => option(o, getPhrase(target, o).text, target))}</ul>
        </>
      )}
      {exercise.type === "gap" && (
        <>
          <p className="prompt">
            <T lang={target} className="gap-line">
              {phrase.tokens.map((w, i) => i === exercise.index ? <span key={i} className="gap-slot">{choice ?? "\u00a0"}</span> : <span key={i}>{w}</span>)}
            </T>
          </p>
          <p className="gloss"><Picture of={PICTURES[exercise.concept]} />{meaning}</p>
          <ul className="options">{exercise.options.map((o) => option(o, o, target))}</ul>
        </>
      )}
      {exercise.type === "build" && (
        <>
          <p className="prompt"><Picture of={PICTURES[exercise.concept]} />{meaning}</p>
          <div className="built" lang={target} dir={target === "ar" ? "rtl" : "ltr"} role="status" aria-label={t("yourAnswer")}>
            {placed.map((i) => <span key={i} className="tile placed">{exercise.tiles[i]}</span>)}
          </div>
          <div className="tiles" lang={target} dir={target === "ar" ? "rtl" : "ltr"}>
            {exercise.tiles.map((w, i) => (
              <button key={i} type="button" className="tile" disabled={done || placed.includes(i)} onClick={() => setPlaced([...placed, i])}>{w}</button>
            ))}
          </div>
          {!done && placed.length > 0 && <button type="button" className="btn small" onClick={() => setPlaced(placed.slice(0, -1))}><Undo2 aria-hidden />{t("undo")}</button>}
        </>
      )}
      {exercise.type === "write" && (
        <>
          <p className="prompt"><Picture of={PICTURES[exercise.concept]} />{meaning}</p>
          <label className="field">
            <span>{t("yourAnswer")}</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} readOnly={done} lang={target} dir="auto" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={200} />
          </label>
        </>
      )}

      <div className="verdict" role="status" data-verdict={verdict ?? undefined}>
        <Mascot mood={!done ? "happy" : verdict === "wrong" ? "oops" : "cheer"} />
        <div>
        {verdict === "correct" && <p><Check aria-hidden /> {t("correct")}</p>}
        {verdict === "almost" && <p><Check aria-hidden /> {t("almost")} <T lang={target}>{solution}</T></p>}
        {done && verdict !== "wrong" && gain && <p className="hint">{t("earned", { xp: gain.xp })} · +{rewards("coins", { count: gain.coins })}</p>}
        {verdict === "wrong" && (
          <>
            <p><CircleAlert aria-hidden /> {t("wrong")} <T lang={exercise.type === "meaning" ? ui : target}>{solution}</T></p>
            {canRepeat && <p className="hint">{t("again")}</p>}
          </>
        )}
        </div>
      </div>
      <div className="row step-actions">
        {done
          ? <button ref={go} type="button" className="btn primary" onClick={onNext}><ContinueLabel /></button>
          : <button type="submit" className="btn primary" disabled={!ready}>{t("check")}</button>}
        {!done && <button type="button" className="btn quiet" onClick={() => { setVerdict("wrong"); onSettle(false); }}>{t("skip")}</button>}
        {done && <PlayPhrase id={exercise.concept} lang={target} />}
        {verdict === "wrong" && given && onAsk && caps.ai && (
          <button type="button" className="btn" onClick={() => onAsk(ai("whyPrompt", { answer: given, correct: solution }))}>{t("why")}</button>
        )}
      </div>
    </form>
  );
}

function ContinueLabel() {
  return useTranslations("common")("continue");
}

/** Speaking is practice, not a test: any outcome can be repeated or passed. */
function SpeakStep({ target, exercise, onNext }: { target: LangCode; exercise: Exercise; onNext(): void }) {
  const t = useTranslations("lesson");
  const ui = useLocale();
  const listening = useListening();
  const v = useTranslations("voice");
  const phrase = getPhrase(target, exercise.concept);
  const [result, setResult] = useState<Transcript | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="step">
      <h2 ref={heading} tabIndex={-1}>{t("speak")}</h2>
      <p className="prompt"><T lang={target}>{phrase.text}</T><PlayPhrase id={exercise.concept} lang={target} /></p>
      {phrase.reading && <p className="reading" dir="ltr">{phrase.reading}</p>}
      <p className="gloss">{getPhrase(ui, exercise.concept).text}</p>
      {listening ? <MicButton lang={target} concept={exercise.concept} onResult={setResult} /> : <p className="notice">{v("unavailable")}</p>}
      <div role="status">{result && <SpeechResult result={result} concept={exercise.concept} target={target} />}</div>
      <div className="row step-actions">
        <button type="button" className={result ? "btn primary" : "btn quiet"} onClick={onNext}>{result ? <ContinueLabel /> : t("skip")}</button>
      </div>
    </div>
  );
}

function SpeechResult({ result, concept, target }: { result: Transcript; concept: Exercise["concept"]; target: LangCode }) {
  const v = useTranslations("voice");
  const p = result.pronunciation;
  const heard = <p dir="auto">{v("heard", { text: result.text })}</p>;
  if (!p) {
    const match = checkAnswer(result.text, getPhrase(target, concept), target) !== "wrong";
    return <div className="speech">{heard}<p>{v(match ? "matched" : "notMatched")}</p><p className="hint">{v("matchNote")}</p></div>;
  }
  return (
    <div className="speech">
      {heard}
      <dl className="scores">
        {([["score", p.overall], ["accuracy", p.accuracy], ["fluency", p.fluency], ["completeness", p.completeness]] as const).map(([k, n]) => (
          <div key={k}><dt>{v(k)}</dt><dd>{n}</dd></div>
        ))}
      </dl>
      <ul className="word-scores">
        {p.words.filter((w) => w.error !== "insertion").map((w, i) => (
          <li key={i} data-level={w.error === "omission" || w.score < 60 ? "low" : w.score < 80 ? "mid" : "high"}>
            {v("wordScore", { word: w.word, score: w.error === "omission" ? 0 : w.score })}
          </li>
        ))}
      </ul>
      <p className="hint">{v("scoreNote")}</p>
    </div>
  );
}
