import { describe, expect, it } from "vitest";
import { CHAPTERS, CONCEPT_IDS, getNote, getPhrase, LESSON_IDS, LESSONS, PICTURES } from "@/core/content";
import { buildLesson, checkAnswer, score, type Exercise } from "@/core/exercises";
import { getLanguage, LANG_CODES, resolveVoice, searchLanguages } from "@/core/languages";

describe("course content", () => {
  it("has every phrase in every language, with a reading for other scripts", () => {
    for (const lang of LANG_CODES) {
      for (const id of CONCEPT_IDS) {
        const p = getPhrase(lang, id);
        expect(p.text.trim(), `${lang}/${id}`).not.toBe("");
        expect(p.tokens.length, `${lang}/${id}`).toBeGreaterThan(0);
        if (["ja", "ko", "zh", "ar", "ru"].includes(lang)) expect(p.reading, `${lang}/${id}`).toMatch(/[a-z]/i);
      }
    }
  });

  it("teaches every concept once, in a lesson that belongs to a chapter", () => {
    expect(LESSONS.flatMap((l) => l.concepts).sort()).toEqual([...CONCEPT_IDS].sort());
    expect(CHAPTERS.flatMap((c) => c.lessons.map((l) => l.id)).sort()).toEqual([...LESSON_IDS].sort());
  });

  it("has no two pictures alike within a lesson, so a picture never fits two answers", () => {
    for (const l of LESSONS) {
      const used = l.concepts.map((c) => PICTURES[c]).filter(Boolean);
      expect(new Set(used).size, l.id).toBe(used.length);
    }
  });

  it("only uses dialogue lines the learner has met", () => {
    const met = new Set<string>();
    for (const l of LESSONS) {
      l.concepts.forEach((c) => met.add(c));
      for (const c of l.dialogue.flatMap((d) => d.say)) expect(met.has(c), `${l.id}: ${c}`).toBe(true);
    }
  });

  it("has a language note for every lesson in English and Romanian", () => {
    for (const lang of LANG_CODES) for (const id of LESSON_IDS) {
      expect(getNote(lang, id, "en").text.length, `${lang}/${id}`).toBeGreaterThan(20);
      expect(getNote(lang, id, "ro").lang).toBe("ro");
    }
  });
});

describe("exercises", () => {
  it("are solvable and unambiguous for every language pair, lesson and several seeds", () => {
    for (const target of LANG_CODES) for (const ui of LANG_CODES) {
      if (ui === target) continue;
      for (const lesson of LESSONS) for (const seed of [1, 99]) {
        for (const e of buildLesson(target, ui, lesson, seed, { audio: true, speech: true })) {
          const where = `${target}<-${ui} ${lesson.id} ${e.type} ${e.concept}`;
          if (e.type === "meaning" || e.type === "listen") {
            expect(e.options, where).toContain(e.concept);
            expect(e.options.length, where).toBe(4);
            const side = e.type === "meaning" ? ui : target;
            expect(new Set(e.options.map((o) => getPhrase(side, o).text)).size, where).toBe(4);
          }
          if (e.type === "gap") {
            expect(e.options, where).toContain(getPhrase(target, e.concept).tokens[e.index]);
            expect(new Set(e.options).size, where).toBe(3);
          }
          if (e.type === "build") {
            const p = getPhrase(target, e.concept);
            expect([...e.tiles].sort(), where).toEqual([...p.tokens].sort());
            expect(checkAnswer(p.tokens.join(" "), p, target), where).toBe("correct");
          }
        }
      }
    }
  });

  it("leaves out what the device cannot do", () => {
    const types = new Set(LESSONS.flatMap((l) => buildLesson("es", "ro", l, 3, { audio: false, speech: false })).map((e: Exercise) => e.type));
    expect(types.has("listen")).toBe(false);
    expect(types.has("speak")).toBe(false);
  });

  it("is fair about case, punctuation, accents and scripts", () => {
    const p = (text: string, reading?: string) => ({ id: "hello" as const, text, reading, tokens: text.split(" ") });
    expect(checkAnswer("  buenos DÍAS ", p("¡Buenos días!"), "es")).toBe("correct");
    expect(checkAnswer("buenos dias", p("¡Buenos días!"), "es")).toBe("almost");
    expect(checkAnswer("buenas noches", p("¡Buenos días!"), "es")).toBe("wrong");
    expect(checkAnswer("konnichiwa", p("こんにちは", "konnichiwa"), "ja")).toBe("almost");
    expect(checkAnswer("こんにちは。", p("こんにちは"), "ja")).toBe("correct");
    expect(checkAnswer("İYİ GÜNLER", p("İyi günler"), "tr")).toBe("correct");
    expect(checkAnswer("strasse", p("Straße"), "de")).toBe("almost");
    expect(checkAnswer("   ", p("Hola"), "es")).toBe("wrong");
    // Voiced kana are different letters, not accents.
    expect(checkAnswer("か", p("が"), "ja")).toBe("wrong");
  });

  it("scores the first try", () => {
    expect(score([true, true, false])).toBe(67);
    expect(score([])).toBe(100);
  });
});

describe("languages", () => {
  it("finds a language by its own name, its English name or without accents", () => {
    expect(searchLanguages("romana").map((l) => l.code)).toContain("ro");
    expect(searchLanguages("german").map((l) => l.code)).toContain("de");
    expect(searchLanguages("日本").map((l) => l.code)).toContain("ja");
    expect(searchLanguages("xyz")).toHaveLength(0);
  });
  it("falls back to the default accent when given an unknown one", () => {
    expect(resolveVoice("en", "xx-XX")).toEqual(resolveVoice("en"));
    expect(resolveVoice("en", "en-US", "male").voice).toBe("en-US-GuyNeural");
    for (const l of LANG_CODES) expect(getLanguage(l).voices.length).toBeGreaterThan(0);
  });
});
