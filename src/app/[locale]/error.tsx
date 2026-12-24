"use client";

import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { error: Error; reset(): void }) {
  const t = useTranslations("common");
  return <div role="alert"><h1>{t("error")}</h1><button className="btn primary" onClick={reset}>{t("retry")}</button></div>;
}
