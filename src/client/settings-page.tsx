"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { getLanguage, resolveVoice, type LangCode } from "@/core/languages";
import { merge, progressSchema } from "@/core/progress";
import { Link, useRouter } from "@/i18n/navigation";
import { api, download } from "./api";
import { useApp, useLanguageName } from "./app-context";
import { chooseCourse } from "./home";
import { InterfaceLanguage } from "./language-settings";
import { prefsStore, progressStore, setPrefs, useHydrated, usePrefs, useProgress, type Prefs } from "./store";
import { Dialog, LanguagePicker, useErrorText } from "./ui";

export function applyTheme(theme: Prefs["theme"]) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

/** An own choice wins over the device's "reduce motion" setting; null goes back to it. */
function applyMotion(on: boolean | null) {
  if (on === null) delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = on ? "on" : "off";
}

export function SettingsPage() {
  const t = useTranslations("settings");
  const l = useTranslations("lang");
  const common = useTranslations("common");
  const account = useTranslations("account");
  const legal = useTranslations("nav");
  const age = useTranslations("age");
  const voices = useTranslations("voices");
  const locale = useLocale();
  const hydrated = useHydrated();
  const prefs = usePrefs();
  const { course } = useProgress();
  const { user, resetWelcome } = useApp();
  const name = useLanguageName();
  const router = useRouter();
  const errorText = useErrorText();
  const [picking, setPicking] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [message, setMessage] = useState("");
  const file = useRef<HTMLInputElement>(null);
  if (!hydrated) return <p className="loading" role="status">{common("loading")}</p>;

  const restore = async (f: File | undefined) => {
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text()) as { progress?: unknown };
      const parsed = progressSchema.parse(raw.progress ?? raw);
      progressStore.set((p) => merge(p, parsed));
      setMessage(t("imported"));
    } catch {
      setMessage(t("importBad"));
    }
  };
  const wipe = async () => {
    if (user) {
      // Sign out first, or syncing would bring the progress straight back.
      try {
        await api("/api/account/session", { method: "DELETE" });
      } catch (e) {
        setWiping(false);
        setMessage(errorText(e));
        return;
      }
      router.refresh();
    }
    resetWelcome();
    progressStore.clear();
    prefsStore.clear();
    applyTheme("system");
    applyMotion(null);
    if ("caches" in window) void caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
    setWiping(false);
    setMessage(common("saved"));
  };

  return (
    <div className="settings">
      <h1>{t("title")}</h1>

      <section aria-labelledby="languages">
        <h2 id="languages">{t("languages")}</h2>
        <div className="setting"><div><h3>{l("interface")}</h3><p className="hint">{l("interfaceHint")}</p></div><InterfaceLanguage /></div>
        <div className="setting">
          <div><h3>{l("learning")}</h3><p className="hint">{l("learningHint")}</p></div>
          <button className="btn" onClick={() => setPicking(true)}>{course.lang ? name(course.lang) : common("search")}</button>
        </div>
        {course.lang && getLanguage(course.lang).voices.length > 1 && <Accent lang={course.lang} />}
      </section>

      <section aria-labelledby="appearance">
        <h2 id="appearance">{t("appearance")}</h2>
        <div className="segmented" role="radiogroup" aria-labelledby="appearance">
          {(["system", "light", "dark"] as const).map((theme) => (
            <label key={theme}><input type="radio" name="theme" checked={prefs.theme === theme} onChange={() => { setPrefs({ theme }); applyTheme(theme); }} /><span>{t(theme)}</span></label>
          ))}
        </div>
        <label className="check"><input type="checkbox" checked={prefs.motion ?? !matchMedia("(prefers-reduced-motion: reduce)").matches} onChange={(e) => { setPrefs({ motion: e.target.checked }); applyMotion(e.target.checked); }} />{t("motion")}</label>
      </section>

      <section aria-labelledby="voice">
        <h2 id="voice">{t("voice")}</h2>
        <label className="check"><input type="checkbox" checked={prefs.audio} onChange={(e) => setPrefs({ audio: e.target.checked })} />{t("voiceOn")}</label>
        <Link className="btn" href="/voices">{voices("change")}</Link>
        <label className="check"><input type="checkbox" checked={prefs.mic} onChange={(e) => setPrefs({ mic: e.target.checked, ...(e.target.checked ? {} : { micConsent: false }) })} />{t("micOn")}</label>
        <p className="hint">{t("micHint")}</p>
        {prefs.age && (
          <div className="setting"><p>{age(prefs.age)}</p><button className="btn small" onClick={() => setPrefs({ age: null, micConsent: false })}>{t("ageChange")}</button></div>
        )}
      </section>

      <section aria-labelledby="account">
        <h2 id="account">{account("title")}</h2>
        <p>{user ? account("signedInAs", { email: user.email }) : account("optional")}</p>
        <Link className="btn" href="/account">{user ? account("title") : account("signIn")}</Link>
      </section>

      <section aria-labelledby="data">
        <h2 id="data">{t("data")}</h2>
        <p className="hint">{t("dataHint")}</p>
        <div className="row">
          <button className="btn" onClick={() => download("vorbelo-progress.json", JSON.stringify({ progress: progressStore.get(), preferences: prefsStore.get() }, null, 2))}>{t("export")}</button>
          <button className="btn" onClick={() => file.current?.click()}>{t("import")}</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} />
          <button className="btn danger" onClick={() => setWiping(true)}>{t("wipe")}</button>
        </div>
        <p role="status">{message}</p>
      </section>

      <p><Link href="/legal">{legal("legal")}</Link></p>

      {picking && (
        <Dialog title={l("learning")} onClose={() => setPicking(false)}>
          <LanguagePicker label={l("learning")} value={course.lang} exclude={locale} onPick={(c) => { chooseCourse(c); setPicking(false); }} />
        </Dialog>
      )}
      {wiping && (
        <Dialog title={t("wipe")} onClose={() => setWiping(false)}>
          <p>{t("wipeConfirm")}</p>
          <div className="row"><button className="btn danger" onClick={() => void wipe()}>{t("wipeYes")}</button><button className="btn" onClick={() => setWiping(false)}>{common("cancel")}</button></div>
        </Dialog>
      )}
    </div>
  );
}

function Accent({ lang }: { lang: LangCode }) {
  const l = useTranslations("lang");
  const { accents } = usePrefs();
  return (
    <label className="field inline"><span>{l("accent")}</span>
      <select value={resolveVoice(lang, accents[lang]).locale} onChange={(e) => setPrefs({ accents: { ...accents, [lang]: e.target.value } })}>
        {getLanguage(lang).voices.map(([locale, label]) => <option key={locale} value={locale}>{label}</option>)}
      </select>
    </label>
  );
}
