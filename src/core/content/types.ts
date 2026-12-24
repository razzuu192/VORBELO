export const CONCEPT_IDS = [
  "hello", "goodMorning", "goodEvening", "goodbye", "howAreYou", "fineThanks", "seeYouTomorrow",
  "whatsYourName", "myNameIs", "niceToMeet", "whereFrom", "iAmFrom", "doYouSpeak", "iSpeakLittle",
  "please", "thankYou", "youreWelcome", "sorry", "yes", "no", "iDontUnderstand", "canYouRepeat",
  "one", "two", "three", "four", "five", "ten", "howMuch",
  "water", "coffee", "tea", "bread", "milk", "apple", "iLikeCoffee",
  "aCoffeePlease", "twoTeas", "withMilk", "anythingElse", "thatsAll", "theBill", "delicious",
  "mother", "father", "sister", "brother", "friend", "thisIsMother", "iHaveBrother",
  "station", "hotel", "toilet", "left", "right", "whereStation", "itsLeft",
  "today", "tomorrow", "yesterday", "now", "monday", "whatTime", "threeOclock",
] as const;

export type ConceptId = (typeof CONCEPT_IDS)[number];

/** A phrase, optionally with a romanised reading. */
export type PhraseEntry = string | readonly [text: string, reading: string];
export type PhraseTable = Readonly<Record<ConceptId, PhraseEntry>>;

export const LESSON_IDS = [
  "greetings", "introductions", "courtesy",
  "numbers", "food", "cafe",
  "family", "directions", "time",
] as const;
export type LessonId = (typeof LESSON_IDS)[number];

export const CHAPTER_IDS = ["first-words", "everyday", "out-and-about"] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR)[number];

export interface LessonDef {
  id: LessonId;
  concepts: readonly ConceptId[];
  /** Who says what. Each line is one or more concepts spoken together. */
  dialogue: readonly { who: "A" | "B"; say: readonly ConceptId[] }[];
}

export interface ChapterDef {
  id: ChapterId;
  level: CefrLevel;
  lessons: readonly LessonDef[];
}
