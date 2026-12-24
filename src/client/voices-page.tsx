"use client";

import { Shuffle, Volume2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { LANG_CODES, type LangCode } from "@/core/languages";
import { genderOf, voicesFor, type StyleId } from "@/core/voices";
import { useApp, useLanguageName } from "./app-context";
import { Mascot } from "./playful";
import { setPrefs, useHydrated, usePrefs, useProgress, type Prefs } from "./store";
import { canSpeakOnDevice, deviceVoices, speakPhrase, useDeviceVoices } from "./voice-engine";

const GROUPS = { female: ["femaleHigh", "female", "femaleLow"], male: ["maleHigh", "male", "maleLow"] } as const satisfies Record<string, readonly StyleId[]>;
const LEVELS = ["high", "medium", "low"] as const;

/** Picking a voice saves it at once and says an example with it. */
export function VoicesPage() {
  const t = useTranslations("voices");
  const voice = useTranslations("voice");
  const common = useTranslations("common");
  const name = useLanguageName();
  const { caps } = useApp();
  const hydrated = useHydrated();
  const prefs = usePrefs();
  const { course } = useProgress();
  const locale = useLocale() as LangCode;
  const settings = useTranslations("settings");
  const ready = useDeviceVoices();
  const wanted = course.lang ?? locale;
  const speakable = (l: LangCode) => caps.voice || (ready && canSpeakOnDevice(l));
  // Some browsers have only a few languages. An example in another one still lets people choose by ear.
  const lang = [wanted, locale, "en" as const, ...LANG_CODES].find(speakable) ?? wanted;
  const can = prefs.audio && speakable(lang);
  const [failed, setFailed] = useState(false);
  if (!hydrated) return <p className="loading" role="status">{common("loading")}</p>;

  const own = ready && !caps.voice ? voicesFor(deviceVoices(), lang) : [];
  const chosen = own.find((v) => v.voiceURI === prefs.voices[lang]);
  const genders = new Set(own.map(genderOf));

  const hear = () => {
    setFailed(false);
    if (can) speakPhrase("iLikeCoffee", lang, { server: caps.voice }).catch(() => setFailed(true));
  };
  const pick = (patch: Partial<Prefs>) => { setPrefs(patch); hear(); };
  const pickStyle = (style: Prefs["voice"]) => {
    const rest = { ...prefs.voices };
    delete rest[lang];
    pick({ voice: style, voices: rest });
  };
  const style = (id: Prefs["voice"], label: string, big = false) => (
    <label key={id} className={big ? "voice wide" : "voice"}>
      <input type="radio" name="voice" checked={!chosen && prefs.voice === id} onChange={() => pickStyle(id)} />
      {id === "mix" ? <Shuffle aria-hidden /> : <span className="voice-bars" data-level={id.endsWith("High") ? "high" : id.endsWith("Low") ? "low" : "medium"} aria-hidden />}
      <span>{label}{big && <small>{t("mixHint")}</small>}</span>
    </label>
  );

  return (
    <div className="voices">
      <header className="voices-head">
        <Mascot />
        <div>
          <h1>{t("title")}</h1>
          <p>{t("lead")}</p>
          <button type="button" className="btn small" disabled={!can} onClick={hear}><Volume2 aria-hidden />{t("again")}</button>
        </div>
      </header>
      {!prefs.audio && <label className="check"><input type="checkbox" checked={false} onChange={() => setPrefs({ audio: true })} />{settings("voiceOn")}</label>}
      {prefs.audio && (course.lang || !can) && !speakable(wanted) &&<p className="notice">{voice("noVoice", { language: name(wanted) })} {t("browser")}</p>}
      <p className="hint">{t("example", { language: name(lang) })}</p>
      <p role="status">{failed ? common("error") : ""}</p>

      {(["female", "male"] as const).map((g) => (
        <fieldset key={g} className="voice-group">
          <legend>{t(g)}</legend>
          {GROUPS[g].map((id, i) => style(id, t(LEVELS[i]!)))}
        </fieldset>
      ))}
      <div className="voice-group">{style("mix", t("mix"), true)}</div>
      {own.length > 0 && !(genders.has("female") && genders.has("male")) && <p className="hint">{t("single")}</p>}

      {own.length > 0 && (
        <fieldset className="voice-group device">
          <legend>{t("device")}</legend>
          {own.map((v) => {
            const g = genderOf(v);
            return (
              <label key={v.voiceURI} className="voice wide">
                <input type="radio" name="voice" checked={chosen === v} onChange={() => pick({ voices: { ...prefs.voices, [lang]: v.voiceURI } })} />
                <Volume2 aria-hidden />
                <span><bdi>{v.name}</bdi><small>{[g && t(g), v.lang].filter(Boolean).join(" · ")}</small></span>
              </label>
            );
          })}
        </fieldset>
      )}
      {own.some((v) => !v.localService) && <p className="hint">{t("online")}</p>}
    </div>
  );
}
