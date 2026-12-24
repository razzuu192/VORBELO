import { UNSPACED, type LangCode } from "../languages";
import { de, en, es, fr, it, nl, pl, pt, ro, tr } from "./phrases/european";
import { ar, ja, ko, ru, zh } from "./phrases/scripts";
import type { ChapterDef, CefrLevel, ConceptId, LessonDef, LessonId, PhraseTable } from "./types";

export * from "./types";
export { getNote } from "./notes";
export { LESSON_PICTURES, PICTURES } from "./pictures";

const TABLES: Record<LangCode, PhraseTable> = { ro, en, es, fr, de, it, pt, pl, tr, ja, ko, zh, ar, ru, nl };

export const CHAPTERS: readonly ChapterDef[] = [
  {
    id: "first-words",
    level: "A1",
    lessons: [
      {
        id: "greetings",
        concepts: ["hello", "goodMorning", "goodEvening", "goodbye", "howAreYou", "fineThanks", "seeYouTomorrow"],
        dialogue: [
          { who: "A", say: ["hello"] }, { who: "B", say: ["hello"] },
          { who: "A", say: ["howAreYou"] }, { who: "B", say: ["fineThanks"] },
          { who: "A", say: ["seeYouTomorrow"] }, { who: "B", say: ["goodbye"] },
        ],
      },
      {
        id: "introductions",
        concepts: ["whatsYourName", "myNameIs", "niceToMeet", "whereFrom", "iAmFrom", "doYouSpeak", "iSpeakLittle"],
        dialogue: [
          { who: "A", say: ["whatsYourName"] }, { who: "B", say: ["myNameIs"] },
          { who: "A", say: ["niceToMeet"] }, { who: "A", say: ["whereFrom"] },
          { who: "B", say: ["iAmFrom"] },
        ],
      },
      {
        id: "courtesy",
        concepts: ["please", "thankYou", "youreWelcome", "sorry", "yes", "no", "iDontUnderstand", "canYouRepeat"],
        dialogue: [
          { who: "A", say: ["doYouSpeak"] }, { who: "B", say: ["sorry"] },
          { who: "B", say: ["iDontUnderstand"] }, { who: "B", say: ["canYouRepeat"] },
          { who: "A", say: ["doYouSpeak"] }, { who: "B", say: ["iSpeakLittle"] },
        ],
      },
    ],
  },
  {
    id: "everyday",
    level: "A1",
    lessons: [
      {
        id: "numbers",
        concepts: ["one", "two", "three", "four", "five", "ten", "howMuch"],
        dialogue: [
          { who: "A", say: ["sorry"] }, { who: "A", say: ["howMuch"] },
          { who: "B", say: ["five"] }, { who: "A", say: ["thankYou"] },
        ],
      },
      {
        id: "food",
        concepts: ["water", "coffee", "tea", "bread", "milk", "apple", "iLikeCoffee"],
        dialogue: [],
      },
      {
        id: "cafe",
        concepts: ["aCoffeePlease", "twoTeas", "withMilk", "anythingElse", "thatsAll", "theBill", "delicious"],
        dialogue: [
          { who: "B", say: ["goodMorning"] }, { who: "A", say: ["aCoffeePlease"] },
          { who: "B", say: ["anythingElse"] }, { who: "A", say: ["thatsAll"] },
          { who: "A", say: ["delicious"] }, { who: "A", say: ["theBill"] },
        ],
      },
    ],
  },
  {
    id: "out-and-about",
    level: "A1",
    lessons: [
      {
        id: "family",
        concepts: ["mother", "father", "sister", "brother", "friend", "thisIsMother", "iHaveBrother"],
        dialogue: [
          { who: "A", say: ["thisIsMother"] }, { who: "B", say: ["niceToMeet"] },
          { who: "B", say: ["iHaveBrother"] },
        ],
      },
      {
        id: "directions",
        concepts: ["station", "hotel", "toilet", "left", "right", "whereStation", "itsLeft"],
        dialogue: [
          { who: "A", say: ["sorry"] }, { who: "A", say: ["whereStation"] },
          { who: "B", say: ["itsLeft"] }, { who: "A", say: ["thankYou"] }, { who: "B", say: ["youreWelcome"] },
        ],
      },
      {
        id: "time",
        concepts: ["today", "tomorrow", "yesterday", "now", "monday", "whatTime", "threeOclock"],
        dialogue: [
          { who: "A", say: ["whatTime"] }, { who: "B", say: ["threeOclock"] },
          { who: "A", say: ["thankYou"] }, { who: "A", say: ["seeYouTomorrow"] },
        ],
      },
    ],
  },
];

export const LESSONS: readonly LessonDef[] = CHAPTERS.flatMap((c) => c.lessons);

/** Levels with published lessons. Everything else is shown as in development. */
export const PUBLISHED_LEVELS: ReadonlySet<CefrLevel> = new Set(CHAPTERS.map((c) => c.level));

export function getLesson(id: string): LessonDef | undefined {
  return LESSONS.find((l) => l.id === id);
}

export function nextLessonId(id: LessonId): LessonId | undefined {
  return LESSONS[LESSONS.findIndex((l) => l.id === id) + 1]?.id;
}

export interface Phrase {
  id: ConceptId;
  /** As shown and spoken. */
  text: string;
  /** Romanised reading, for languages in other scripts. */
  reading?: string;
  /** Words, for exercises that rebuild a sentence. */
  tokens: string[];
}

export function getPhrase(lang: LangCode, id: ConceptId): Phrase {
  const entry = TABLES[lang][id];
  const [raw, reading] = typeof entry === "string" ? [entry, undefined] : entry;
  const tokens = raw
    .split(/\s+/)
    .map((t) => t.replace(/^[¿¡]+|[.,!?！？。，、؟،]+$/gu, ""))
    .filter(Boolean);
  return { id, text: UNSPACED.has(lang) ? raw.replaceAll(" ", "") : raw, reading, tokens };
}

/** True when the phrase is a sentence (ends with sentence punctuation). */
export function isSentence(p: Phrase): boolean {
  return /[.!?！？。؟]$/u.test(p.text);
}
