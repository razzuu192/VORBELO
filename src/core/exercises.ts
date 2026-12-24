import { getPhrase, isSentence, LESSONS, type ConceptId, type LessonDef, type Phrase } from "./content";
import { UNSPACED, type LangCode } from "./languages";

/** Deterministic random numbers, so a lesson can be rebuilt from its seed. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export type Exercise =
  /** Read a phrase in the learning language, choose its meaning. */
  | { type: "meaning"; concept: ConceptId; options: ConceptId[] }
  /** Hear a phrase, choose what was said. Needs audio. */
  | { type: "listen"; concept: ConceptId; options: ConceptId[] }
  /** Put the words of a sentence in order. */
  | { type: "build"; concept: ConceptId; tiles: string[] }
  /** Fill the missing word of a sentence. */
  | { type: "gap"; concept: ConceptId; index: number; options: string[] }
  /** Write the translation. */
  | { type: "write"; concept: ConceptId }
  /** Say it aloud. Needs a microphone and speech recognition; never graded as wrong. */
  | { type: "speak"; concept: ConceptId };

export interface ExerciseSupport {
  audio: boolean;
  speech: boolean;
}

/** Exercises that count towards the score. */
export const isGraded = (e: Exercise) => e.type !== "speak";

function distractors(target: LangCode, ui: LangCode, id: ConceptId, pool: readonly ConceptId[], random: () => number): ConceptId[] {
  const seen = new Set([getPhrase(target, id).text, getPhrase(ui, id).text]);
  const out: ConceptId[] = [];
  const everything = LESSONS.flatMap((l) => l.concepts);
  // Prefer the same kind (word or sentence) so the answer is not obvious from its length.
  const kind = isSentence(getPhrase(target, id));
  const sameKind = (c: ConceptId) => isSentence(getPhrase(target, c)) === kind;
  const near = shuffle(pool, random);
  const far = shuffle(everything, random);
  for (const c of [...near.filter(sameKind), ...far.filter(sameKind), ...near, ...far]) {
    if (out.length === 3) break;
    const a = getPhrase(target, c).text;
    const b = getPhrase(ui, c).text;
    if (c === id || seen.has(a) || seen.has(b)) continue;
    seen.add(a).add(b);
    out.push(c);
  }
  return out;
}

export function buildExercises(
  target: LangCode,
  ui: LangCode,
  concepts: readonly ConceptId[],
  seed: number,
  support: ExerciseSupport,
): Exercise[] {
  const random = rng(seed);
  const choose = (type: "meaning" | "listen", concept: ConceptId): Exercise => ({
    type,
    concept,
    options: shuffle([concept, ...distractors(target, ui, concept, concepts, random)], random),
  });

  const order = shuffle(concepts, random);
  const phrases = new Map<ConceptId, Phrase>(concepts.map((c) => [c, getPhrase(target, c)]));
  const recognise = order.slice(0, 5).map((c) => choose("meaning", c));
  const listen = support.audio ? shuffle(concepts, random).slice(0, 3).map((c) => choose("listen", c)) : [];

  const produce: Exercise[] = [];
  const sentences = order.filter((c) => phrases.get(c)!.tokens.length >= 3);
  for (const [i, c] of sentences.slice(0, 4).entries()) {
    const { tokens } = phrases.get(c)!;
    if (i % 2 === 0) {
      let tiles = shuffle(tokens, random);
      if (tiles.join(" ") === tokens.join(" ")) tiles = [...tokens].reverse();
      produce.push({ type: "build", concept: c, tiles });
      continue;
    }
    const index = Math.floor(random() * tokens.length);
    const answer = tokens[index]!;
    const inSentence = new Set(tokens.map((t) => t.toLowerCase()));
    const others = shuffle([...new Set(LESSONS.flatMap((l) => l.concepts).flatMap((o) => getPhrase(target, o).tokens))], random)
      .filter((t) => !inSentence.has(t.toLowerCase()))
      .slice(0, 2);
    produce.push({ type: "gap", concept: c, index, options: shuffle([answer, ...others], random) });
  }

  const write: Exercise[] = shuffle(concepts, random).slice(0, 2).map((concept) => ({ type: "write", concept }));
  const speak: Exercise[] = support.speech ? order.slice(-2).map((concept) => ({ type: "speak", concept })) : [];
  // From recognising, to understanding by ear, to producing.
  return [...recognise, ...listen, ...produce, ...write, ...speak];
}

export function buildLesson(target: LangCode, ui: LangCode, lesson: LessonDef, seed: number, support: ExerciseSupport) {
  return buildExercises(target, ui, lesson.concepts, seed, support);
}

export type Verdict = "correct" | "almost" | "wrong";

const LOOSE: Partial<Record<LangCode, [RegExp, string][]>> = {
  de: [[/ß/g, "ss"]],
  ar: [[/[أإآ]/g, "ا"], [/ى/g, "ي"], [/ة/g, "ه"]],
  ru: [[/ё/g, "е"]],
};

function strict(text: string, lang: LangCode): string {
  let s = text.normalize("NFC").toLocaleLowerCase(lang).replace(/[’‘`´]/g, "'").replace(/[^\p{L}\p{M}\p{N}']+/gu, " ").trim();
  if (UNSPACED.has(lang)) s = s.replaceAll(" ", "");
  return s;
}

function loose(text: string, lang: LangCode): string {
  let s = strict(text, lang);
  for (const [from, to] of LOOSE[lang] ?? []) s = s.replace(from, to);
  // Drop accents, except where a combining mark is a different letter (Japanese, Korean).
  if (lang !== "ja" && lang !== "ko") s = s.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").replace(/ı/g, "i").replace(/ł/g, "l");
  return s.replace(/[ ']/g, "");
}

/**
 * Checks a typed answer. Case and punctuation never matter. Missing accents, or
 * a romanised answer for another script, count as right but are pointed out.
 */
export function checkAnswer(answer: string, phrase: Phrase, lang: LangCode): Verdict {
  if (!answer.trim()) return "wrong";
  if (strict(answer, lang) === strict(phrase.text, lang)) return "correct";
  if (loose(answer, lang) === loose(phrase.text, lang)) return "almost";
  if (phrase.reading && loose(answer, "en") === loose(phrase.reading, "en")) return "almost";
  return "wrong";
}

/** Percentage of graded exercises right on the first attempt. */
export function score(firstTry: readonly boolean[]): number {
  return firstTry.length ? Math.round((firstTry.filter(Boolean).length / firstTry.length) * 100) : 100;
}
