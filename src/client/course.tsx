"use client";

import { Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { CEFR, CHAPTERS, LESSON_PICTURES, LESSONS, PUBLISHED_LEVELS } from "@/core/content";
import { getLanguage, type LangCode } from "@/core/languages";
import { lessonKeyOf } from "@/core/progress";
import { Link, useRouter } from "@/i18n/navigation";
import { useLanguageName } from "./app-context";
import { chooseCourse } from "./home";
import { Picture, Stars } from "./playful";
import { LevelStrip } from "./rewards";
import { progressStore, useHydrated, useProgress } from "./store";
import { Bar, LanguagePicker } from "./ui";
import { AudioNotice } from "./voice";

/** /learn opens the current course, or asks for one. */
export function LearnIndex() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const hydrated = useHydrated();
  const { course } = useProgress();
  useEffect(() => {
    const { lang } = progressStore.get().course;
    if (lang) router.replace(`/learn/${lang}`);
  }, [router]);
  if (!hydrated || course.lang) return <p className="loading" role="status">{t("common.loading")}</p>;
  return (
    <>
      <h1>{t("home.choose")}</h1>
      <p className="hint">{t("lang.learningHint")}</p>
      <LanguagePicker label={t("home.choose")} exclude={locale} onPick={(l) => { chooseCourse(l); router.push(`/learn/${l}`); }} />
    </>
  );
}

export function Course({ target }: { target: LangCode }) {
  const t = useTranslations("learn");
  const chapters = useTranslations("chapters");
  const lessons = useTranslations("lessons");
  const name = useLanguageName();
  const progress = useProgress();
  const total = LESSONS.length;
  const done = LESSONS.filter((l) => progress.lessons[lessonKeyOf(target, l.id)]).length;
  const nextUp = LESSONS.find((l) => !progress.lessons[lessonKeyOf(target, l.id)])?.id;

  // Opening a course makes it the current one.
  useEffect(() => {
    if (progressStore.get().course.lang !== target) chooseCourse(target);
  }, [target]);

  return (
    <div className="course">
      <header className="course-head">
        <span className="glyph-letter xl" aria-hidden lang={target}>{getLanguage(target).glyph}</span>
        <div>
          <h1>{t("title", { language: name(target) })}</h1>
          <p>{t("lessons", { done, total })}</p>
          <Bar value={done} max={total} label={t("lessons", { done, total })} />
          <Link className="btn small" href="/settings#languages">{t("change")}</Link>
        </div>
      </header>
      <LevelStrip />
      <AudioNotice lang={target} />

      {CHAPTERS.map((chapter, i) => (
        <section key={chapter.id} aria-labelledby={`c-${chapter.id}`} className="chapter">
          <h2 id={`c-${chapter.id}`}><small>{chapter.level} · {t("chapter", { n: i + 1 })}</small>{chapters(chapter.id)}</h2>
          <ol className="stops">
            {chapter.lessons.map((lesson) => {
              const state = progress.lessons[lessonKeyOf(target, lesson.id)];
              return (
                <li key={lesson.id} data-done={!!state} data-next={lesson.id === nextUp}>
                  <Link href={`/learn/${target}/${lesson.id}`} className="stop">
                    <span className="stop-mark" aria-hidden>{state ? <Check /> : null}</span>
                    <Picture of={LESSON_PICTURES[lesson.id]} />
                    <span className="stop-text">
                      <strong>{lessons(`${lesson.id}.title`)}</strong>
                      <span>{lessons(`${lesson.id}.goal`)}</span>
                      {state && <span className="hint"><Stars score={state.best} /> {t("done", { score: state.best })}</span>}
                    </span>
                    <span className="stop-go">{state ? t("again") : t("start")}</span>
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href={`/learn/${target}/check/${chapter.id}`} className="stop check-stop">
                <span className="stop-mark" aria-hidden />
                <span className="stop-text"><strong>{t("assessment")}</strong><span>{t("assessmentHint")}</span></span>
                <span className="stop-go">{t("start")}</span>
              </Link>
            </li>
          </ol>
        </section>
      ))}

      <section aria-labelledby="levels">
        <h2 id="levels">{t("levels")}</h2>
        <ul className="levels">
          {CEFR.map((level) => (
            <li key={level} data-open={PUBLISHED_LEVELS.has(level)}>
              <strong>{level}</strong>
              <span>{PUBLISHED_LEVELS.has(level) ? t("available", { count: CHAPTERS.filter((c) => c.level === level).flatMap((c) => c.lessons).length }) : t("inProgress")}</span>
            </li>
          ))}
        </ul>
        <p className="hint">{t("levelNote")}</p>
        <p className="hint">{t("reviewNote")} <Link href="/legal/contact">{useTranslations("lesson")("report")}</Link></p>
      </section>
    </div>
  );
}
