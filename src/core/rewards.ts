import { addXp, emptyPurse, totalXp, XP_ANSWER, XP_LESSON, type Progress, type Purse } from "./progress";

/**
 * Coins, levels and boosts. Coins come only from learning and are never sold.
 * A boost is a number of right answers, not a countdown, so taking a break
 * never wastes one. Everything is stored as counters that only grow, per
 * device, which is what lets merge() combine devices without double counting.
 */
export const COINS_ANSWER = 1;
export const COINS_LEVEL = 20;
export const LESSON_BONUS = { xp: XP_LESSON, coins: 10 };
export const PRACTICE_BONUS = { xp: 0, coins: 5 };
export type Bonus = typeof LESSON_BONUS;

export const BOOSTS = [
  { id: "double", kind: "double", times: 2, answers: 20, price: 30 },
  { id: "doubleBig", kind: "double", times: 2, answers: 60, price: 75 },
  { id: "triple", kind: "triple", times: 3, answers: 20, price: 60 },
] as const;
export type Boost = (typeof BOOSTS)[number];
type Kind = Boost["kind"];

/** Level n starts at 50·n·(n−1) XP: 0, 100, 300, 600, 1000… */
const startOf = (level: number) => 50 * level * (level - 1);
export function levelOf(xp: number): { level: number; into: number; size: number } {
  const level = Math.floor((1 + Math.sqrt(1 + (4 * xp) / 50)) / 2);
  return { level, into: xp - startOf(level), size: startOf(level + 1) - startOf(level) };
}

const sum = (p: Progress, key: keyof Purse) => Object.values(p.wallet).reduce((s, purse) => s + purse[key], 0);
const rawCoins = (p: Progress) => sum(p, "earned") + COINS_LEVEL * (levelOf(totalXp(p)).level - 1) - sum(p, "spent");
const rawLeft = (p: Progress, kind: Kind) => sum(p, kind) - sum(p, `${kind}Used`);

/** Below zero only if two offline devices used the same coins or boost. */
export const coins = (p: Progress) => Math.max(0, rawCoins(p));
export const boostLeft = (p: Progress, kind: Kind) => Math.max(0, rawLeft(p, kind));

function bump(p: Progress, device: string, add: Partial<Purse>): Progress {
  const purse = { ...(p.wallet[device] ?? emptyPurse()) };
  for (const key of Object.keys(add) as (keyof Purse)[]) purse[key] += add[key]!;
  return { ...p, wallet: { ...p.wallet, [device]: purse } };
}

/** An old shortfall is forgiven, so what a person earns or buys now always shows. */
const addCoins = (p: Progress, device: string, n: number) => bump(p, device, { earned: n + Math.max(0, -rawCoins(p)) });

/** The boost the next right answer will use. The strongest goes first. */
export function activeBoost(p: Progress): { kind: Kind; times: number; left: number } | null {
  for (const [kind, times] of [["triple", 3], ["double", 2]] as const) {
    const left = boostLeft(p, kind);
    if (left > 0) return { kind, times, left };
  }
  return null;
}

/** What a right answer is worth now. */
export const answerGain = (p: Progress): Bonus => ({ xp: XP_ANSWER * (activeBoost(p)?.times ?? 1), coins: COINS_ANSWER });

export function rewardAnswer(p: Progress, device: string, now: number): Progress {
  const boost = activeBoost(p);
  const { xp, coins: n } = answerGain(p);
  const paid = addXp(addCoins(p, device, n), device, xp, now);
  return boost ? bump(paid, device, { [`${boost.kind}Used`]: 1 }) : paid;
}

export function rewardFinish(p: Progress, device: string, bonus: Bonus, now: number): Progress {
  const paid = addCoins(p, device, bonus.coins);
  return bonus.xp ? addXp(paid, device, bonus.xp, now) : paid;
}

/** Returns the same object when there are not enough coins. */
export function buyBoost(p: Progress, device: string, boost: Boost): Progress {
  if (coins(p) < boost.price) return p;
  return bump(p, device, { spent: boost.price, [boost.kind]: boost.answers + Math.max(0, -rawLeft(p, boost.kind)) });
}
