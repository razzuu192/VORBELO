import { describe, expect, it } from "vitest";
import { addXp, emptyProgress, merge, progressSchema, totalXp, type Progress } from "@/core/progress";
import { activeBoost, boostLeft, BOOSTS, buyBoost, coins, levelOf, LESSON_BONUS, rewardAnswer, rewardFinish } from "@/core/rewards";

const NOW = new Date(2026, 11, 23, 10).getTime();
const PHONE = "phone00001", LAPTOP = "laptop0001";
const [double, , triple] = BOOSTS;
const answers = (p: Progress, n: number, device = PHONE) => { for (let i = 0; i < n; i++) p = rewardAnswer(p, device, NOW); return p; };

describe("levels", () => {
  it("start exactly where they should", () => {
    for (const [xp, level] of [[0, 1], [99, 1], [100, 2], [299, 2], [300, 3], [600, 4], [4499, 9], [4500, 10], [499_950, 100]] as const) expect(levelOf(xp).level, `${xp} XP`).toBe(level);
    expect(levelOf(150)).toEqual({ level: 2, into: 50, size: 200 });
  });
  it("each new level brings coins once", () => {
    const p = addXp(emptyProgress(), PHONE, 300, NOW);
    expect(coins(p)).toBe(40);
    expect(coins(merge(p, p))).toBe(40);
  });
});

describe("coins and boosts", () => {
  it("pays for answers and for finishing", () => {
    const p = rewardFinish(answers(emptyProgress(), 10), PHONE, LESSON_BONUS, NOW);
    expect(coins(p)).toBe(20);
    expect(totalXp(p)).toBe(40);
  });

  it("sells nothing without enough coins", () => {
    const p = answers(emptyProgress(), 29);
    expect(buyBoost(p, PHONE, double)).toBe(p);
    expect(coins(buyBoost(answers(p, 1), PHONE, double))).toBe(0);
  });

  it("counts right answers, strongest boost first, then goes back to normal", () => {
    let p = answers(emptyProgress(), 40);
    p = { ...p, wallet: { [PHONE]: { ...p.wallet[PHONE]!, earned: 90 } } };
    p = buyBoost(buyBoost(p, PHONE, double), PHONE, triple);
    expect(coins(p)).toBe(0);
    const start = totalXp(p);
    p = answers(p, 20);
    expect(totalXp(p) - start).toBe(20 * 6);
    expect(activeBoost(p)).toEqual({ kind: "double", times: 2, left: 20 });
    p = answers(p, 21);
    expect(totalXp(p) - start).toBe(20 * 6 + 20 * 4 + 2);
    expect(activeBoost(p)).toBeNull();
  });
});

describe("wallets on several devices", () => {
  const base = buyBoost(answers(emptyProgress(), 45), PHONE, double);

  it("merge in any order without double counting", () => {
    const a = answers(base, 5), b = answers(base, 3, LAPTOP), c = answers(emptyProgress(), 2, "tablet0001");
    expect(merge(a, b)).toEqual(merge(b, a));
    expect(merge(merge(a, b), c)).toEqual(merge(a, merge(b, c)));
    const all = merge(merge(a, b), b);
    expect(boostLeft(all, "double")).toBe(12);
    expect(progressSchema.parse(all)).toEqual(all);
  });

  it("forgive a boost used twice offline, so the next one works in full", () => {
    let p = merge(answers(base, 20), answers(base, 20, LAPTOP));
    expect(boostLeft(p, "double")).toBe(0);
    p = buyBoost(p, PHONE, double);
    expect(boostLeft(p, "double")).toBe(20);
  });

  it("forgive coins spent twice offline, so new coins show at once", () => {
    const rich = answers(emptyProgress(), 30);
    let p = merge(buyBoost(rich, PHONE, double), buyBoost(rich, LAPTOP, double));
    expect(coins(p)).toBe(0);
    p = answers(p, 3);
    expect(coins(p)).toBe(3);
  });
});

it("accepts progress saved before coins existed", () => {
  const { wallet, ...old } = addXp(emptyProgress(), PHONE, 50, NOW);
  expect(wallet).toEqual({});
  const read = progressSchema.parse(old);
  expect(read.wallet).toEqual({});
  // A database row from before is merged without passing through the schema.
  expect(merge(old as Progress, answers(emptyProgress(), 1, LAPTOP)).wallet[LAPTOP]!.earned).toBe(1);
  expect(progressSchema.safeParse({ ...old, wallet: { [PHONE]: { earned: -5 } } }).success).toBe(false);
});
