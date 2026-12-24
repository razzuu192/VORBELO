"use client";

import { ArrowLeft, MessagesSquare, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { getLesson, getNote, getPhrase, LESSON_PICTURES, nextLessonId, PICTURES, type LessonId } from "@/core/content";
import { buildLesson, type Exercise } from "@/core/exercises";
import type { LangCode } from "@/core/languages";
import { completeLesson } from "@/core/progress";
import { LESSON_BONUS } from "@/core/rewards";
import { Link } from "@/i18n/navigation";
import { AiChat } from "./ai-chat";
import { useApp, useListening } from "./app-context";
import { chooseCourse } from "./home";
import { Picture } from "./playful";
import { Player, type PlayerResult } from "./player";
import { RunResult } from "./rewards";
import { progressStore } from "./store";
import { T } from "./ui";
import { AudioNotice, PlayPhrase, PlayText, useCanSpeak } from "./voice";
import { speakPhrase, stopSpeaking } from "./voice-engine";

/** A different exercise order for every attempt. */
const newSeed = () => Date.now();

export function LessonView({ target, id }: { target: LangCode; id: LessonId }) {
  const t = useTranslations("lesson");
  const l = useTranslations("lessons");
  const common = useTranslations("common");
  const ui = useLocale();
  const { caps } = useApp();
  const lesson = getLesson(id)!;
  const audio = useCanSpeak(target);
  const speech = useListening() !== null;
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [result, setResult] = useState<PlayerResult | null>(null);
  const [helper, setHelper] = useState(false);
  const [ask, setAsk] = useState<{ id: number; text: string }>();
  const top = useRef<HTMLDivElement>(null);
  const note = getNote(target, id, ui);

  useEffect(() => stopSpeaking, []);
  // A lesson opened from a link makes its course the current one, as the course page does.
  useEffect(() => {
    if (progressStore.get().course.lang !== target) chooseCourse(target);
  }, [target]);

  const askAi = (text: string) => { setHelper(true); setAsk({ id: Date.now(), text }); };
  const start = () => {
    stopSpeaking();
    setExercises(buildLesson(target, ui, lesson, newSeed(), { audio, speech }));
    top.current?.scrollIntoView();
  };
  const finish = (r: PlayerResult) => {
    progressStore.set((p) => completeLesson(p, target, id, r.score, Date.now()));
    setResult(r);
  };

  return (
    <div className="lesson" data-helper={helper} ref={top}>
      <div className="lesson-main">
        <div className="lesson-bar">
          <Link href={`/learn/${target}`} className="btn small quiet"><ArrowLeft aria-hidden className="flip" />{t("leave")}</Link>
          <button type="button" className="btn small" aria-expanded={helper} aria-controls="helper" onClick={() => setHelper(!helper)}><MessagesSquare aria-hidden />{t("ask")}</button>
        </div>

        {result ? <Finished target={target} id={id} result={result} onAsk={askAi} />
          : exercises ? <><h1 className="run-title">{l(`${id}.title`)}</h1><Player target={target} exercises={exercises} bonus={LESSON_BONUS} onDone={finish} onAsk={askAi} /></>
          : (
            <>
              <Picture of={LESSON_PICTURES[id]} className="big" />
              <h1>{l(`${id}.title`)}</h1>
              <p className="goal"><strong>{t("goal")}:</strong> {l(`${id}.goal`)}</p>
              <p>{l(`${id}.explain`)}</p>
              <PlayExplanation text={l(`${id}.explain`)} lang={ui} />

              <aside className="note" aria-label={t("note")}>
                <h2>{t("note")}</h2>
                <p lang={note.lang} dir="ltr">{note.text}</p>
                {note.lang !== ui && <p className="hint">{t("noteEnglish")}</p>}
              </aside>

              <section aria-labelledby="phrases">
                <h2 id="phrases">{t("phrases")}</h2>
                <AudioNotice lang={target} />
                <ul className="phrases">
                  {lesson.concepts.map((c) => {
                    const p = getPhrase(target, c);
                    return (
                      <li key={c}>
                        <Picture of={PICTURES[c]} />
                        <div>
                          <T lang={target} className="phrase">{p.text}</T>
                          {p.reading && <span className="reading" dir="ltr">{p.reading}</span>}
                          <span className="gloss">{getPhrase(ui, c).text}</span>
                        </div>
                        <PlayPhrase id={c} lang={target} />
                      </li>
                    );
                  })}
                </ul>
              </section>

              {lesson.dialogue.length > 0 && <Dialogue target={target} id={id} server={caps.voice} audio={audio} />}
              <button type="button" className="btn primary large" onClick={start}>{t("startExercises")}</button>
            </>
          )}
      </div>

      {/* Stays mounted once opened, so the conversation survives between exercises. */}
      <aside id="helper" className="helper" hidden={!helper} aria-label={t("ask")}>
        <div className="dialog-head"><h2>{t("ask")}</h2><button type="button" className="icon-btn" onClick={() => setHelper(false)} aria-label={common("close")}><X aria-hidden /></button></div>
        <AiChat target={target} lesson={id} ask={ask} compact />
      </aside>
    </div>
  );
}

function PlayExplanation({ text, lang }: { text: string; lang: LangCode }) {
  const ai = useTranslations("ai");
  return <PlayText text={text} lang={lang} label={ai("listen")} />;
}

function Dialogue({ target, id, server, audio }: { target: LangCode; id: LessonId; server: boolean; audio: boolean }) {
  const t = useTranslations("lesson");
  const v = useTranslations("voice");
  const ui = useLocale();
  const { dialogue } = getLesson(id)!;
  const [shown, setShown] = useState<ReadonlySet<number>>(new Set());
  const [active, setActive] = useState<number | null>(null);
  const run = useRef(0);
  useEffect(() => () => { run.current++; }, []);

  const playAll = async () => {
    const mine = ++run.current;
    for (const [i, line] of dialogue.entries()) {
      for (const c of line.say) {
        if (run.current !== mine) return;
        setActive(i);
        try { await speakPhrase(c, target, { server }); } catch { setActive(null); return; }
      }
    }
    if (run.current === mine) setActive(null);
  };
  const stop = () => { run.current++; stopSpeaking(); setActive(null); };

  return (
    <section aria-labelledby="dialogue">
      <h2 id="dialogue">{t("dialogue")}</h2>
      <p className="hint">{t("dialogueHint")}</p>
      {audio && <button type="button" className="btn small" onClick={() => (active === null ? void playAll() : stop())}>{active === null ? v("playAll") : v("stop")}</button>}
      <ol className="dialogue">
        {dialogue.map((line, i) => (
          <li key={i} data-who={line.who} data-active={active === i}>
            <button type="button" aria-expanded={shown.has(i)} onClick={() => setShown((s) => { const n = new Set(s); if (!n.delete(i)) n.add(i); return n; })}>
              <T lang={target}>{line.say.map((c) => getPhrase(target, c).text).join(" ")}</T>
              {shown.has(i) && <span className="gloss" lang={ui}>{line.say.map((c) => getPhrase(ui, c).text).join(" ")}</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Finished({ target, id, result, onAsk }: { target: LangCode; id: LessonId; result: PlayerResult; onAsk(text: string): void }) {
  const t = useTranslations("lesson");
  const ai = useTranslations("ai");
  const { caps } = useApp();
  const [text, setText] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const next = nextLessonId(id);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section className="finished">
      <h1 ref={heading} tabIndex={-1}>{t("finished")}</h1>
      <RunResult result={result} />
      {caps.ai && (
        <form className="writing" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onAsk(ai("feedbackPrompt", { text: text.trim() })); }}>
          <label className="field"><span>{t("writing")}</span><span className="hint">{t("writingHint")}</span>
            <textarea rows={3} maxLength={600} value={text} lang={target} dir="auto" onChange={(e) => setText(e.target.value)} />
          </label>
          <button className="btn" disabled={!text.trim()}>{t("getFeedback")}</button>
        </form>
      )}
      <div className="row">
        {next && <Link className="btn primary" href={`/learn/${target}/${next}`}>{t("next")}</Link>}
        <Link className={next ? "btn" : "btn primary"} href={`/learn/${target}`}>{t("backToCourse")}</Link>
      </div>
    </section>
  );
}
