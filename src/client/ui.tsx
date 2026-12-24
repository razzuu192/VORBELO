"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ErrorCode } from "@/server/http";
import { getLanguage, searchLanguages, type LangCode } from "@/core/languages";
import { ApiError } from "./api";

/** Text in a given language, with the right direction, font and pronunciation for screen readers. */
export function T({ lang, children, className }: { lang: LangCode; children: ReactNode; className?: string }) {
  return <span lang={lang} dir={getLanguage(lang).dir} className={className}>{children}</span>;
}

export function Dialog({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const t = useTranslations("common");
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      // React has already removed the dialog, so the browser cannot do this itself.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return (
    <dialog ref={ref} className="dialog" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="dialog-head">
        <h2 id={id}>{title}</h2>
        <button className="icon-btn" onClick={onClose} aria-label={t("close")}><X aria-hidden /></button>
      </div>
      {children}
    </dialog>
  );
}

/** Searchable grid of languages. Each is marked by a letter it is known for, never a flag. */
export function LanguagePicker({ value, onPick, exclude, label }: { value?: LangCode | null; onPick(code: LangCode): void; exclude?: LangCode; label: string }) {
  const t = useTranslations("common");
  const [query, setQuery] = useState("");
  const found = searchLanguages(query).filter((l) => l.code !== exclude);
  return (
    <div className="picker" role="group" aria-label={label}>
      <label className="search">
        <Search aria-hidden />
        <span className="sr-only">{t("search")}</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} />
      </label>
      <ul className="glyphs">
        {found.map((l) => (
          <li key={l.code}>
            <button type="button" className="glyph" aria-pressed={value === l.code} onClick={() => onPick(l.code)}>
              <span className="glyph-letter" aria-hidden lang={l.code}>{l.glyph}</span>
              <span lang={l.code} dir={l.dir}>{l.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {found.length === 0 && <p role="status">{t("noResults")}</p>}
    </div>
  );
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}>
      <span style={{ inlineSize: `${percent}%` }} />
    </div>
  );
}

/** Turns any failure into a sentence for people. */
export function useErrorText() {
  const t = useTranslations();
  return (error: unknown): string => {
    const code: ErrorCode | "offline" | undefined = error instanceof ApiError ? error.code : undefined;
    switch (code) {
      case "offline": return t("common.offline");
      case "rate_limited": return t("common.rateLimited");
      case "budget_reached": return t("ai.paused");
      case "bad_login": return t("account.badLogin");
      case "email_taken": return t("account.emailTaken");
      case "bad_email": return t("account.badEmail");
      case "bad_password": return t("account.badPassword");
      case "common_password": return t("account.commonPassword");
      case "link_expired": return t("account.resetBad");
      default: return t("common.error");
    }
  };
}
