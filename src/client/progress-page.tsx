"use client";

import { Check } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { LESSONS, type LessonId } from "@/core/content";
import type { LangCode } from "@/core/languages";
import { ACHIEVEMENTS, stats } from "@/core/progress";
import { Link } from "@/i18n/navigation";
import { useLanguageName } from "./app-context";
import { LevelStrip } from "./rewards";
import { progressStore, useHydrated, useProgress } from "./store";
import { Bar } from "./ui";

export function ProgressPage() {
  const t = useTranslations("progress");
  const lessons = useTranslations("lessons");
  const common = useTranslations("common");
  const nav = useTranslations("nav");
  const format = useFormatter();
  const name = useLanguageName();
  const progress = useProgress();
  const hydrated = useHydrated();
  const [now] = useState(() => Date.now());
  if (!hydrated) return <p className="loading" role="status">{common("loading")}</p>;

  const s = stats(progress, now);
  const history = Object.entries(progress.lessons).sort(([, a], [, b]) => b.last - a.last);
  const languages = [...new Set(history.map(([k]) => k.split("/")[0] as LangCode))];
  const peak = Math.max(1, ...s.week.map((d) => d.xp));
  const noon = (day: string) => new Date(`${day}T12:00:00Z`);

  return (
    <>
      <h1>{t("title")}</h1>
      <LevelStrip />
      {s.xp === 0 && <div className="notice"><p>{t("empty")}</p><Link className="btn primary" href="/learn">{nav("learn")}</Link></div>}
      <dl className="stats">
        {([["xp", s.xp], ["streak", s.streak], ["lessons", s.lessonsDone], ["words", s.wordsSeen], ["mastered", s.wordsMastered]] as const).map(([k, n]) => (
          <div key={k}><dt>{t(k)}</dt><dd>{format.number(n)}</dd></div>
        ))}
      </dl>
      <p className="hint">{t("streakHint")}</p>

      <section className="split">
        <div>
          <h2>{t("week")}</h2>
          <ol className="week">
            {s.week.map((d) => (
              <li key={d.day}>
                <span className="week-bar" aria-hidden><span style={{ blockSize: `${(d.xp / peak) * 100}%` }} /></span>
                <span className="week-day">{format.dateTime(noon(d.day), { weekday: "short", timeZone: "UTC" })}</span>
                <span className="week-xp">{d.xp}<span className="sr-only"> XP</span></span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2>{t("goal")}</h2>
          <p>{t("goalOf", { done: s.daysThisWeek, goal: progress.goal.days })}</p>
          <Bar value={s.daysThisWeek} max={progress.goal.days} label={t("goal")} />
          <label className="field inline"><span>{t("goalSet")}</span>
            <select value={progress.goal.days} onChange={(e) => progressStore.set((p) => ({ ...p, goal: { days: Number(e.target.value), at: Date.now() } }))}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>
      </section>

      {languages.length > 0 && (
        <section>
          <h2>{t("cefr", { level: "A1" })}</h2>
          {languages.map((l) => {
            const n = history.filter(([k]) => k.startsWith(`${l}/`)).length;
            return <div key={l} className="cefr-row"><span>{name(l)}</span><Bar value={n} max={LESSONS.length} label={name(l)} /><span>{n}/{LESSONS.length}</span></div>;
          })}
        </section>
      )}

      <section>
        <h2>{t("achievements")}</h2>
        <ul className="badges">
          {ACHIEVEMENTS.map((a) => {
            const earned = s.achievements.includes(a);
            return <li key={a} data-earned={earned}><span className="badge-mark" aria-hidden>{earned && <Check />}</span>{t(`a.${a}`)}<span className="hint">{earned ? t("earned") : t("notYet")}</span></li>;
          })}
        </ul>
      </section>

      {history.length > 0 && (
        <section>
          <h2>{t("history")}</h2>
          <ul className="history">
            {history.slice(0, 30).map(([k, v]) => {
              const [lang, id] = k.split("/") as [LangCode, LessonId];
              return <li key={k}><Link href={`/learn/${lang}/${id}`}>{lessons(`${id}.title`)}</Link><span>{name(lang)}</span><span>{v.best}%</span><time dateTime={new Date(v.last).toISOString()}>{format.dateTime(v.last, { dateStyle: "medium" })}</time></li>;
            })}
          </ul>
        </section>
      )}
    </>
  );
}
