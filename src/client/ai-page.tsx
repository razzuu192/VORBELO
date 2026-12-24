"use client";

import { useLocale, useTranslations } from "next-intl";
import { AiChat } from "./ai-chat";
import { chooseCourse } from "./home";
import { useHydrated, useProgress } from "./store";
import { LanguagePicker } from "./ui";

export function AiPage() {
  const t = useTranslations();
  const locale = useLocale();
  const hydrated = useHydrated();
  const { course } = useProgress();
  return (
    <>
      <h1>{t("ai.title")}</h1>
      <p className="lead">{t("ai.intro")}</p>
      {!hydrated ? <p role="status">{t("common.loading")}</p>
        : course.lang ? <AiChat key={course.lang} target={course.lang} />
        : <><h2>{t("home.choose")}</h2><LanguagePicker label={t("home.choose")} exclude={locale} onPick={chooseCourse} /></>}
    </>
  );
}
