import { readFileSync } from "node:fs";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { en } from "@/content/legal/en";
import { ro } from "@/content/legal/ro";
import { LEGAL_DOCS } from "@/content/legal/types";
import { LANG_CODES, type LangCode } from "@/core/languages";

type Tree = { [k: string]: string | Tree };
const load = (l: LangCode) => JSON.parse(readFileSync(`messages/${l}.json`, "utf8")) as Tree;
const flat = (t: Tree, prefix = ""): [string, string][] =>
  Object.entries(t).flatMap(([k, v]) => (typeof v === "string" ? [[prefix + k, v] as [string, string]] : flat(v, `${prefix}${k}.`)));

const english = new Map(flat(load("en")));
const VALUES = { times: 2, coins: "3 coins", service: "PayPal", site: "paypal.me", language: "X", n: 1, total: 9, done: 2, goal: 3, score: 80, count: 5, xp: 10, text: "T", word: "W", provider: "P", id: "ID", answer: "A", correct: "C", email: "E", date: "D", level: "A1" };
const vars = (s: string) => [...new Set([...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]!))].sort();
const tags = (s: string) => [...s.matchAll(/<(\w+)>/g)].map((m) => m[1]!).sort();

describe.each(LANG_CODES.map((l) => [l] as const))("interface texts: %s", (locale) => {
  const messages = load(locale);
  const mine = new Map(flat(messages));

  it("has exactly the same keys as English, none empty", () => {
    expect([...mine.keys()].sort()).toEqual([...english.keys()].sort());
    for (const [k, v] of mine) expect(v.trim(), k).not.toBe("");
  });

  it("keeps every variable and tag, and formats without errors for 0, 1, 2, 5 and 21", () => {
    for (const [k, v] of mine) {
      expect(vars(v), k).toEqual(vars(english.get(k)!));
      expect(tags(v), k).toEqual(tags(english.get(k)!));
    }
    const t = createTranslator({ locale, messages: messages as never, onError: (e) => { throw e; } }) as unknown as { (k: string, v?: object): string; rich(k: string, v: object): unknown };
    for (const [k, v] of mine) {
      if (tags(v).length) t.rich(k, { terms: (c: unknown) => c, privacy: (c: unknown) => c });
      else for (const count of [0, 1, 2, 5, 21]) expect(t(k, { ...VALUES, count }), k).not.toContain("{");
    }
  });
});

describe("legal documents", () => {
  it("have the same structure and placeholders in English and Romanian", () => {
    const shape = (s: string) => s.trim().split("\n").map((l) => (l.startsWith("## ") ? "h" : l.startsWith("- ") ? "li" : l ? "p" : "")).join(",");
    const holes = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!).sort();
    for (const d of LEGAL_DOCS) {
      expect(shape(ro[d]), d).toBe(shape(en[d]));
      expect(holes(ro[d]), d).toEqual(holes(en[d]));
    }
  });
});
