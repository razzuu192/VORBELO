"use client";

import { useLocale, useTranslations } from "next-intl";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { emptyProgress, merge, progressSchema } from "@/core/progress";
import type { LangCode } from "@/core/languages";
import { WELCOME_COOKIE } from "@/core/welcome";
import type { Capabilities } from "@/server/capabilities";
import { api } from "./api";
import { Dialog } from "./ui";
import { prefsStore, progressStore, setPrefs, usePrefs } from "./store";
import { browserCanRecognize } from "./voice-engine";

export type SyncState = "idle" | "synced" | "failed";

interface AppContextValue {
  caps: Capabilities;
  user: { id: string; email: string } | null;
  sync: SyncState;
  syncNow(): Promise<boolean>;
  /** Asks for an age group once. Resolves true for 16 or older. */
  requireAdult(): Promise<boolean>;
  /** Age group, then an explanation of where audio goes. Resolves true if accepted. */
  requireMic(): Promise<boolean>;
  /** The sign-in screen was skipped on this device. */
  welcomed: boolean;
  skipWelcome(): void;
  /** Forgets the choice, when a person deletes this device's data. */
  resetWelcome(): void;
}

const AppContext = createContext<AppContextValue | null>(null);
export const useApp = () => use(AppContext)!;

type Ask = { kind: "age" | "minor" | "mic"; resolve(ok: boolean): void };

const rememberSkip = (seconds: number) => {
  document.cookie = `${WELCOME_COOKIE}=1; path=/; max-age=${seconds}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
};

export function AppProvider({ caps, user, seenWelcome, children }: { caps: Capabilities; user: AppContextValue["user"]; seenWelcome: boolean; children: ReactNode }) {
  const [welcomed, setWelcomed] = useState(seenWelcome);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [sync, setSync] = useState<SyncState>("idle");
  const running = useRef<Promise<boolean> | null>(null);
  const userId = user?.id;

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    if (running.current) return running.current;
    const run = async () => {
      const { owner } = prefsStore.get();
      // Someone else's synced progress is on this device: never mix accounts.
      if (owner && owner !== userId) progressStore.set(emptyProgress);
      if (owner !== userId) setPrefs({ owner: userId });
      try {
        const res = await api("/api/progress", { method: "PUT", body: progressStore.get() });
        const remote = progressSchema.parse(await res.json());
        const merged = merge(progressStore.get(), remote);
        if (JSON.stringify(merged) !== JSON.stringify(progressStore.get())) progressStore.set((local) => merge(local, remote));
        setSync("synced");
        return true;
      } catch {
        setSync("failed");
        return false;
      }
    };
    running.current = run().finally(() => { running.current = null; });
    return running.current;
  }, [userId]);

  // Sync on arrival, shortly after each change, and when the connection returns.
  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout>;
    let last = "";
    const later = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const now = JSON.stringify(progressStore.get());
        if (now === last) return;
        if (await syncNow()) last = JSON.stringify(progressStore.get());
      }, delay);
    };
    later(0);
    const unsubscribe = progressStore.subscribe(() => later(1500));
    const online = () => later(0);
    window.addEventListener("online", online);
    return () => { clearTimeout(timer); unsubscribe(); window.removeEventListener("online", online); };
  }, [userId, syncNow]);

  const open = useCallback((kind: Ask["kind"]) => new Promise<boolean>((resolve) => setAsk({ kind, resolve })), []);

  const requireAdult = useCallback(async () => {
    const { age } = prefsStore.get();
    if (age === "adult") return true;
    return open(age === "minor" ? "minor" : "age");
  }, [open]);

  const requireMic = useCallback(async () => {
    if (!(await requireAdult())) return false;
    if (prefsStore.get().micConsent) return true;
    return open("mic");
  }, [open, requireAdult]);

  const skipWelcome = useCallback(() => { rememberSkip(31_536_000); setWelcomed(true); }, []);
  const resetWelcome = useCallback(() => { rememberSkip(0); setWelcomed(false); }, []);

  const value = useMemo(
    () => ({ caps, user, sync, syncNow, requireAdult, requireMic, welcomed, skipWelcome, resetWelcome }),
    [caps, user, sync, syncNow, requireAdult, requireMic, welcomed, skipWelcome, resetWelcome],
  );
  const answer = (ok: boolean) => { ask?.resolve(ok); setAsk(null); };

  return (
    <AppContext value={value}>
      {children}
      {ask && <AskDialog kind={ask.kind} byAzure={caps.voice} onAnswer={answer} onMinor={() => setAsk({ ...ask, kind: "minor" })} />}
    </AppContext>
  );
}

function AskDialog({ kind, byAzure, onAnswer, onMinor }: { kind: Ask["kind"]; byAzure: boolean; onAnswer(ok: boolean): void; onMinor(): void }) {
  const t = useTranslations();
  if (kind === "mic") {
    return (
      <Dialog title={t("voice.consentTitle")} onClose={() => onAnswer(false)}>
        <p>{t(byAzure ? "voice.consentAzure" : "voice.consentBrowser")}</p>
        <p>{t("voice.consentHow")}</p>
        <div className="row">
          <button className="btn primary" onClick={() => { setPrefs({ micConsent: true, mic: true }); onAnswer(true); }}>{t("voice.consentAccept")}</button>
          <button className="btn" onClick={() => onAnswer(false)}>{t("voice.consentDecline")}</button>
        </div>
      </Dialog>
    );
  }
  if (kind === "minor") {
    return (
      <Dialog title={t("age.title")} onClose={() => onAnswer(false)}>
        <p>{t("age.minorInfo")}</p>
        <button className="btn primary" onClick={() => onAnswer(false)}>{t("common.continue")}</button>
      </Dialog>
    );
  }
  return (
    <Dialog title={t("age.title")} onClose={() => onAnswer(false)}>
      <p>{t("age.why")}</p>
      <div className="row">
        <button className="btn" onClick={() => { setPrefs({ age: "minor" }); onMinor(); }}>{t("age.minor")}</button>
        <button className="btn" onClick={() => { setPrefs({ age: "adult" }); onAnswer(true); }}>{t("age.adult")}</button>
      </div>
    </Dialog>
  );
}

/** Whether speaking exercises can really run here, and with which engine. */
export function useListening(): "azure" | "browser" | null {
  const { caps } = useApp();
  const prefs = usePrefs();
  if (!prefs.mic || prefs.age === "minor") return null;
  if (caps.voice) return "azure";
  return caps.browserRecognition && browserCanRecognize() ? "browser" : null;
}

/** Name of a language, written in the interface language. */
export function useLanguageName() {
  const locale = useLocale();
  return useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "language" });
    return (code: LangCode) => names.of(code) ?? code;
  }, [locale]);
}
