import { z } from "zod";
import { CONCEPT_IDS, LESSON_IDS, LESSONS, type ConceptId, type LessonId } from "./content";
import { LANG_CODES, type LangCode } from "./languages";

/**
 * Learning progress. The same document lives in the browser for guests and in
 * the database for people with an account. merge() is commutative, associative
 * and idempotent, so devices can sync in any order without losing anything:
 * XP and coins are counted per device, everything else keeps the furthest state.
 */
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.number().int().nonnegative().max(8.64e15);
const device = z.string().regex(/^[a-z0-9]{6,16}$/);
const count = z.number().int().min(0).max(100_000_000);
/** Counters that only grow; see rewards.ts. The balance is the difference. */
const purse = z.object({ earned: count, spent: count, double: count, doubleUsed: count, triple: count, tripleUsed: count });
const lessonKey = z.string().max(40).refine((k) => {
  const [lang, id] = k.split("/");
  return (LANG_CODES as readonly string[]).includes(lang!) && (LESSON_IDS as readonly string[]).includes(id!);
});
const wordKey = z.string().max(40).refine((k) => {
  const [lang, id] = k.split("/");
  return (LANG_CODES as readonly string[]).includes(lang!) && (CONCEPT_IDS as readonly string[]).includes(id!);
});

export const progressSchema = z.object({
  v: z.literal(1),
  lessons: z.record(lessonKey, z.object({ best: z.number().int().min(0).max(100), first: time, last: time })),
  words: z.record(wordKey, z.object({ box: z.number().int().min(0).max(5), due: time, at: time })),
  /** day -> device -> XP */
  days: z.record(day, z.record(device, z.number().int().min(0).max(100_000))),
  /** device -> coins and boosts. Missing in progress saved before they existed. */
  wallet: z.record(device, purse).default({}),
  goal: z.object({ days: z.number().int().min(1).max(7), at: time }),
  /** The language being learned. Independent of the interface language. */
  course: z.object({ lang: z.enum(LANG_CODES).nullable(), at: time }),
});

export type Progress = z.infer<typeof progressSchema>;
export type Purse = z.infer<typeof purse>;
export const emptyPurse = (): Purse => ({ earned: 0, spent: 0, double: 0, doubleUsed: 0, triple: 0, tripleUsed: 0 });

export const emptyProgress = (): Progress => ({ v: 1, lessons: {}, words: {}, days: {}, wallet: {}, goal: { days: 3, at: 0 }, course: { lang: null, at: 0 } });

export const lessonKeyOf = (lang: LangCode, id: LessonId) => `${lang}/${id}`;
export const wordKeyOf = (lang: LangCode, id: ConceptId) => `${lang}/${id}`;

const DAY = 86_400_000;
/** Days until a word comes back, by box. Reaching box 4 counts as mastered. */
const INTERVALS = [0, 1, 3, 7, 16, 35];
export const MASTERED_BOX = 4;

export function dayOf(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addXp(p: Progress, device: string, xp: number, now: number): Progress {
  const today = dayOf(now);
  const day = p.days[today] ?? {};
  return { ...p, days: { ...p.days, [today]: { ...day, [device]: Math.min(100_000, (day[device] ?? 0) + xp) } } };
}

export function reviewWord(p: Progress, lang: LangCode, id: ConceptId, right: boolean, now: number): Progress {
  const key = wordKeyOf(lang, id);
  const old = p.words[key];
  let box: number;
  if (!old) box = right ? 1 : 0;
  // Extra practice before a word is due neither promotes it nor hurts.
  else if (right) box = now >= old.due ? Math.min(5, old.box + 1) : old.box;
  else box = Math.max(0, old.box - 2);
  const due = old && right && now < old.due ? old.due : now + INTERVALS[box]! * DAY;
  return { ...p, words: { ...p.words, [key]: { box, due, at: Math.max(now, (old?.at ?? 0) + 1) } } };
}

export const XP_LESSON = 20;
export const XP_ANSWER = 2;

export function completeLesson(p: Progress, lang: LangCode, id: LessonId, best: number, now: number): Progress {
  const key = lessonKeyOf(lang, id);
  const old = p.lessons[key];
  return {
    ...p,
    lessons: { ...p.lessons, [key]: { best: Math.max(best, old?.best ?? 0), first: Math.min(now, old?.first ?? now), last: Math.max(now, old?.last ?? now) } },
  };
}

function mergeRecord<T>(a: Record<string, T>, b: Record<string, T>, join: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? join(out[k]!, v) : v;
  return out;
}

export function merge(a: Progress, b: Progress): Progress {
  return {
    v: 1,
    lessons: mergeRecord(a.lessons, b.lessons, (x, y) => ({ best: Math.max(x.best, y.best), first: Math.min(x.first, y.first), last: Math.max(x.last, y.last) })),
    words: mergeRecord(a.words, b.words, (x, y) => {
      if (x.at !== y.at) return x.at > y.at ? x : y;
      if (x.box !== y.box) return x.box > y.box ? x : y;
      return x.due >= y.due ? x : y;
    }),
    days: mergeRecord(a.days, b.days, (x, y) => mergeRecord(x, y, Math.max)),
    // Rows stored before coins existed have no wallet.
    wallet: mergeRecord(a.wallet ?? {}, b.wallet ?? {}, (x, y) => mergeRecord(x, y, Math.max) as Purse),
    goal: a.goal.at !== b.goal.at ? (a.goal.at > b.goal.at ? a.goal : b.goal) : a.goal.days >= b.goal.days ? a.goal : b.goal,
    course: a.course.at !== b.course.at ? (a.course.at > b.course.at ? a.course : b.course) : (a.course.lang ?? "") >= (b.course.lang ?? "") ? a.course : b.course,
  };
}

export const ACHIEVEMENTS = ["firstLesson", "chapter", "course", "polyglot", "words25", "days7", "xp500"] as const;
export type Achievement = (typeof ACHIEVEMENTS)[number];

export interface Stats {
  xp: number;
  /** Consecutive days with activity, ending today or yesterday. */
  streak: number;
  activeDays: number;
  daysThisWeek: number;
  lessonsDone: number;
  wordsSeen: number;
  wordsMastered: number;
  achievements: Achievement[];
  week: { day: string; xp: number }[];
}

const xpOn = (p: Progress, d: string) => Object.values(p.days[d] ?? {}).reduce((s, n) => s + n, 0);

export const totalXp = (p: Progress) => Object.keys(p.days).reduce((s, d) => s + xpOn(p, d), 0);

/** Moves by whole calendar days, so clock changes cannot skip or repeat one. */
function shiftDay(now: number, by: number): string {
  const d = new Date(now);
  return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + by, 12).getTime());
}

export function stats(p: Progress, now: number): Stats {
  const active = Object.keys(p.days).filter((d) => xpOn(p, d) > 0);
  const xp = totalXp(p);

  let streak = 0;
  let offset = xpOn(p, shiftDay(now, 0)) > 0 ? 0 : -1;
  while (xpOn(p, shiftDay(now, offset)) > 0) { streak++; offset--; }

  const weekday = (new Date(now).getDay() + 6) % 7; // Monday first
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = shiftDay(now, i - weekday);
    return { day: d, xp: xpOn(p, d) };
  });

  const words = Object.values(p.words);
  const done = Object.keys(p.lessons);
  const byLang = new Map<string, Set<string>>();
  for (const k of done) {
    const [lang, id] = k.split("/") as [string, string];
    byLang.set(lang, (byLang.get(lang) ?? new Set()).add(id));
  }
  const langs = [...byLang.values()];
  const wordsMastered = words.filter((w) => w.box >= MASTERED_BOX).length;
  const test: Record<Achievement, boolean> = {
    firstLesson: done.length >= 1,
    chapter: langs.some((s) => LESSONS.slice(0, 3).every((l) => s.has(l.id)) || LESSONS.slice(3, 6).every((l) => s.has(l.id)) || LESSONS.slice(6, 9).every((l) => s.has(l.id))),
    course: langs.some((s) => LESSONS.every((l) => s.has(l.id))),
    polyglot: byLang.size >= 2,
    words25: words.length >= 25,
    days7: active.length >= 7,
    xp500: xp >= 500,
  };
  return {
    xp, streak, activeDays: active.length, daysThisWeek: week.filter((d) => d.xp > 0).length,
    lessonsDone: done.length, wordsSeen: words.length, wordsMastered,
    achievements: ACHIEVEMENTS.filter((a) => test[a]), week,
  };
}

export function dueWords(p: Progress, lang: LangCode, now: number): ConceptId[] {
  return Object.entries(p.words)
    .filter(([k, w]) => k.startsWith(`${lang}/`) && w.due <= now)
    .sort(([, a], [, b]) => a.due - b.due)
    .map(([k]) => k.split("/")[1] as ConceptId);
}

export function knownWords(p: Progress, lang: LangCode): ConceptId[] {
  return Object.keys(p.words).filter((k) => k.startsWith(`${lang}/`)).map((k) => k.split("/")[1] as ConceptId);
}
