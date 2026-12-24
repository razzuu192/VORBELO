"use client";

import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { LangCode } from "@/core/languages";
import { Link, useRouter } from "@/i18n/navigation";
import { useApp, useLanguageName } from "./app-context";
import { InterfaceLanguage } from "./language-settings";
import { Mascot } from "./playful";
import { progressStore, useHydrated, useProgress } from "./store";
import { LanguagePicker } from "./ui";
import { VideoTeaser } from "./videos";
import { Welcome } from "./welcome";

export function chooseCourse(lang: LangCode) {
  progressStore.set((p) => ({ ...p, course: { lang, at: Date.now() } }));
}

export function Home() {
  const { user, welcomed } = useApp();
  return user || welcomed ? <Start /> : <Welcome />;
}

function Start() {
  const t = useTranslations("home");
  const locale = useLocale();
  const router = useRouter();
  const name = useLanguageName();
  const hydrated = useHydrated();
  const { course } = useProgress();
  return (
    <div className="home">
      <div className="home-top"><InterfaceLanguage compact /></div>
      <section className="hero">
        <Mascot wave />
        <h1>{t("title")}</h1>
        <p className="lead">{t("lead")}</p>
        {hydrated && course.lang && (
          <Link className="btn primary large" href={`/learn/${course.lang}`}>{t("resume", { language: name(course.lang) })}<ArrowRight aria-hidden className="flip" /></Link>
        )}
      </section>
      <section aria-labelledby="choose">
        <h2 id="choose">{t("choose")}</h2>
        <LanguagePicker label={t("choose")} exclude={locale} value={hydrated ? course.lang : null} onPick={(l) => { chooseCourse(l); router.push(`/learn/${l}`); }} />
      </section>
      {locale === "ro" && <VideoTeaser />}
      <section className="promises">
        {([["p1t", "p1"], ["p2t", "p2"], ["p3t", "p3"]] as const).map(([h, p]) => (
          <div key={h}><h2>{t(h)}</h2><p>{t(p)}</p></div>
        ))}
      </section>
      <p className="motto">{t("motto")}</p>
    </div>
  );
}
