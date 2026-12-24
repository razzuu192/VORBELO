import { describe, expect, it } from "vitest";
import { addXp, completeLesson, dueWords, emptyProgress, merge, progressSchema, reviewWord, stats, type Progress } from "@/core/progress";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 23, 10).getTime(); // a Wednesday

function phone(): Progress {
  let p = addXp(emptyProgress(), "phone00001", 20, NOW);
  p = completeLesson(p, "es", "greetings", 80, NOW);
  return reviewWord(p, "es", "hello", true, NOW);
}
function laptop(): Progress {
  let p = addXp(emptyProgress(), "laptop0001", 10, NOW - DAY);
  p = addXp(p, "laptop0001", 5, NOW);
  p = completeLesson(p, "es", "greetings", 100, NOW - DAY);
  p = reviewWord(p, "es", "hello", false, NOW + 1000);
  return { ...p, goal: { days: 5, at: 9 }, course: { lang: "es", at: 7 } };
}

describe("merging devices", () => {
  it("does not depend on order and never double counts", () => {
    const a = phone(), b = laptop(), c = addXp(emptyProgress(), "tablet0001", 7, NOW);
    expect(merge(a, b)).toEqual(merge(b, a));
    expect(merge(merge(a, b), c)).toEqual(merge(a, merge(b, c)));
    const once = merge(a, b);
    expect(merge(once, b)).toEqual(once);
    expect(stats(once, NOW).xp).toBe(35);
  });
  it("keeps the best score, the newest word state and the newest choices", () => {
    const m = merge(phone(), laptop());
    expect(m.lessons["es/greetings"]!.best).toBe(100);
    expect(m.words["es/hello"]!.box).toBe(0);
    expect(m.goal.days).toBe(5);
    expect(m.course.lang).toBe("es");
    expect(progressSchema.parse(m)).toEqual(m);
  });
});

describe("spaced repetition", () => {
  it("moves a word on only when it is due", () => {
    let p = reviewWord(emptyProgress(), "fr", "hello", true, NOW);
    expect(dueWords(p, "fr", NOW)).toEqual([]);
    p = reviewWord(p, "fr", "hello", true, NOW + 1000);
    expect(p.words["fr/hello"]!.box).toBe(1);
    expect(dueWords(p, "fr", NOW + DAY)).toEqual(["hello"]);
    p = reviewWord(p, "fr", "hello", true, NOW + DAY);
    expect(p.words["fr/hello"]!.box).toBe(2);
  });
});

describe("statistics", () => {
  it("counts a streak up to yesterday and keeps XP after a gap", () => {
    let p = emptyProgress();
    for (const d of [1, 2, 3, 6]) p = addXp(p, "phone00001", 10, NOW - d * DAY);
    const s = stats(p, NOW);
    expect(s.streak).toBe(3);
    expect(s.xp).toBe(40);
    expect(s.daysThisWeek).toBe(2); // Monday and Tuesday
    expect(stats(p, NOW + 5 * DAY).streak).toBe(0);
    expect(stats(p, NOW + 5 * DAY).xp).toBe(40);
  });
});

describe("validation of stored and synced data", () => {
  it("rejects unknown keys, impossible numbers and foreign files", () => {
    const base = emptyProgress();
    expect(progressSchema.safeParse({ ...base, lessons: { "xx/greetings": { best: 1, first: 0, last: 0 } } }).success).toBe(false);
    expect(progressSchema.safeParse({ ...base, lessons: { "es/greetings": { best: 101, first: 0, last: 0 } } }).success).toBe(false);
    expect(progressSchema.safeParse({ ...base, days: { "2026-01-01": { "<script>": 1 } } }).success).toBe(false);
    expect(progressSchema.safeParse({ hello: "world" }).success).toBe(false);
  });
});
