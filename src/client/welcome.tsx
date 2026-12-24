"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LANG_CODES, getLanguage } from "@/core/languages";
import { SignedOut } from "./account-page";
import { useApp } from "./app-context";
import { InterfaceLanguage } from "./language-settings";
import { Mascot } from "./playful";
import { Logo } from "./shell";

/** First screen for guests: sign in, create an account, or go on without one. */
export function Welcome() {
  const t = useTranslations();
  const { skipWelcome } = useApp();
  const [message, setMessage] = useState("");
  return (
    <div className="welcome">
      <section className="welcome-intro">
        <p className="brand"><Logo /><span>Vorbelo</span></p>
        <Mascot wave />
        <h1>{t("home.title")}</h1>
        <p>{t("home.lead")}</p>
        <div className="welcome-letters" aria-hidden>
          {LANG_CODES.map((l) => <span key={l} lang={l}>{getLanguage(l).glyph}</span>)}
        </div>
      </section>
      <section className="welcome-account" aria-label={t("account.title")}>
        <div className="home-top"><InterfaceLanguage compact /></div>
        <p role="status" className="success">{message}</p>
        <SignedOut onMessage={setMessage} />
        <div className="welcome-skip">
          <button type="button" className="btn large" onClick={skipWelcome}>{t("account.skip")}<ArrowRight aria-hidden className="flip" /></button>
        </div>
      </section>
    </div>
  );
}
