"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { getLanguage, type LangCode } from "@/core/languages";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Dialog, LanguagePicker } from "./ui";

/** Changes the interface language only. next-intl remembers it in the NEXT_LOCALE cookie. */
export function InterfaceLanguage({ compact }: { compact?: boolean }) {
  const t = useTranslations("lang");
  const locale = useLocale();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const pick = (code: LangCode) => {
    setOpen(false);
    router.replace(path, { locale: code });
  };
  return (
    <>
      <button type="button" className={compact ? "btn small" : "btn"} onClick={() => setOpen(true)}>
        <Globe aria-hidden />
        <span className={compact ? "sr-only" : undefined}>{t("interface")}: </span>
        {getLanguage(locale).name}
      </button>
      {open && (
        <Dialog title={t("interface")} onClose={() => setOpen(false)}>
          <p className="hint">{t("interfaceHint")}</p>
          <LanguagePicker label={t("interface")} value={locale} onPick={pick} />
        </Dialog>
      )}
    </>
  );
}
