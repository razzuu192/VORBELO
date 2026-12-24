"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { STYLE_IDS } from "@/core/voices";
import { emptyProgress, progressSchema, type Progress } from "@/core/progress";

/** Preferences that belong to this browser and are never sent to the server. */
export const prefsSchema = z.object({
  /** Random label that keeps XP from two devices apart when they sync. */
  device: z.string().regex(/^[a-z0-9]{6,16}$/),
  age: z.enum(["adult", "minor"]).nullable().catch(null),
  audio: z.boolean().catch(true),
  mic: z.boolean().catch(true),
  micConsent: z.boolean().catch(false),
  accents: z.record(z.string(), z.string()).catch({}),
  theme: z.enum(["system", "light", "dark"]).catch("system"),
  /** null follows the device's own "reduce motion" setting. */
  motion: z.boolean().nullable().catch(null),
  /** The kind of voice for every language; "mix" changes it from phrase to phrase. */
  voice: z.enum([...STYLE_IDS, "mix"]).catch("female"),
  /** A particular voice of this device, chosen for one language. */
  voices: z.record(z.string(), z.string()).catch({}),
  /** Account whose synced progress is on this device, so accounts never mix. */
  owner: z.string().nullable().catch(null),
});
export type Prefs = z.infer<typeof prefsSchema>;

const newDevice = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join("");
const serverPrefs: Prefs = { device: "server", age: null, audio: true, mic: true, micConsent: false, accents: {}, theme: "system", motion: null, voice: "female", voices: {}, owner: null };

function createStore<T>(key: string, schema: z.ZodType<T>, make: () => T, serverValue: T) {
  const listeners = new Set<() => void>();
  let value: T | undefined;
  const notify = () => listeners.forEach((l) => l());

  const load = (): T => {
    try {
      const parsed = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
      if (parsed.success) return parsed.data;
    } catch { /* Storage blocked or damaged: start fresh. */ }
    return make();
  };
  const get = () => (value ??= load());

  if (typeof window !== "undefined") {
    // Another tab changed it.
    window.addEventListener("storage", (e) => {
      if (e.key === key || e.key === null) { value = undefined; notify(); }
    });
  }
  return {
    get,
    set(update: (old: T) => T) {
      // Re-read first, so two open tabs do not overwrite each other.
      value = update(load());
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private mode: keep it in memory. */ }
      notify();
    },
    /** Saves the current value if nothing is stored yet. */
    keep() {
      try { if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(get())); } catch { /* Private mode. */ }
    },
    clear() {
      try { localStorage.removeItem(key); } catch { /* Nothing stored. */ }
      value = undefined;
      notify();
    },
    use: () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, get, () => serverValue),
    subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  };
}

const EMPTY = emptyProgress();
export const progressStore = createStore<Progress>("lingua:progress", progressSchema, emptyProgress, EMPTY);
export const prefsStore = createStore<Prefs>("lingua:prefs", prefsSchema, () => ({ ...serverPrefs, device: newDevice() }), serverPrefs);

export const useProgress = progressStore.use;
export const usePrefs = prefsStore.use;
/** This browser's label. Saved on first use, so a reload does not look like another device. */
export const deviceId = () => { prefsStore.keep(); return prefsStore.get().device; };
export const setPrefs = (patch: Partial<Prefs>) => prefsStore.set((p) => ({ ...p, ...patch }));

/** False during server rendering and the first client render. */
export const useHydrated = () => useSyncExternalStore(() => () => {}, () => true, () => false);
