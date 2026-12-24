"use client";

import { Coins, Zap } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { totalXp } from "@/core/progress";
import { boostLeft, BOOSTS, buyBoost, coins, COINS_ANSWER, COINS_LEVEL, LESSON_BONUS, levelOf, PRACTICE_BONUS, type Boost } from "@/core/rewards";
import { Link } from "@/i18n/navigation";
import { Confetti, Mascot, Stars } from "./playful";
import type { PlayerResult } from "./player";
import { deviceId, progressStore, useHydrated, useProgress } from "./store";
import { Bar } from "./ui";

function LevelBar() {
  const t = useTranslations("rewards");
  const { level, into, size } = levelOf(totalXp(useProgress()));
  return (
    <div className="level">
      <strong>{t("level", { level })}</strong>
      <Bar value={into} max={size} label={t("level", { level })} />
      <span className="hint">{t("toNext", { count: size - into, level: level + 1 })}</span>
    </div>
  );
}

/** Level and coins, with the way to the boosts. Phones have no room for a sixth tab. */
export function LevelStrip() {
  const t = useTranslations("rewards");
  const progress = useProgress();
  return (
    <div className="level-strip">
      <LevelBar />
      <span className="coins"><Coins aria-hidden />{t("coins", { count: coins(progress) })}</span>
      <Link className="btn small" href="/boosts"><Zap aria-hidden />{t("title")}</Link>
    </div>
  );
}

/** What one lesson or practice brought. */
export function RunResult({ result, scored = true }: { result: PlayerResult; scored?: boolean }) {
  const t = useTranslations("rewards");
  const lesson = useTranslations("lesson");
  return (
    <>
      <div className="party"><Mascot mood="cheer" />{scored && <Stars score={result.score} big />}<Confetti /></div>
      <p className="result">
        {scored && <span>{lesson("score", { score: result.score })}</span>}
        {result.xp > 0 && <span>{lesson("earned", { xp: result.xp })}</span>}
        <span>+{t("coins", { count: result.coins })}</span>
      </p>
      {result.newLevel && <p className="level-up"><Zap aria-hidden />{t("levelUp", { level: result.newLevel })}</p>}
      <LevelStrip />
    </>
  );
}

export function BoostsPage() {
  const t = useTranslations("rewards");
  const common = useTranslations("common");
  const format = useFormatter();
  const hydrated = useHydrated();
  const progress = useProgress();
  const [bought, setBought] = useState(false);
  if (!hydrated) return <p className="loading" role="status">{common("loading")}</p>;

  const have = coins(progress);
  const owned = (["triple", "double"] as const).map((kind) => ({ times: kind === "triple" ? 3 : 2, left: boostLeft(progress, kind) })).filter((b) => b.left > 0);
  const buy = (boost: Boost) => {
    const before = progressStore.get();
    progressStore.set((p) => buyBoost(p, deviceId(), boost));
    setBought(progressStore.get().wallet !== before.wallet && coins(progressStore.get()) < coins(before));
  };

  return (
    <>
      <h1>{t("title")}</h1>
      <p className="lead">{t("intro")}</p>
      <div className="level-strip">
        <LevelBar />
        <dl className="stats"><div><dt>{t("yourCoins")}</dt><dd>{format.number(have)}</dd></div></dl>
      </div>
      {owned.length > 0 && (
        <ul className="owned">
          {owned.map((b) => <li key={b.times}><Zap aria-hidden /><strong>{t("boost", { times: b.times })}</strong> {t("left", { count: b.left })}</li>)}
        </ul>
      )}
      <p className="success" role="status">{bought ? t("bought") : ""}</p>

      <section>
        <ul className="boosts">
          {BOOSTS.map((boost) => (
            <li key={boost.id}>
              <h2 id={`b-${boost.id}`}>{t("boost", { times: boost.times })}</h2>
              <p id={`f-${boost.id}`}>{t("boostFor", { count: boost.answers })}</p>
              <button type="button" className="btn primary" disabled={have < boost.price} aria-describedby={`b-${boost.id} f-${boost.id}`} onClick={() => buy(boost)}>
                {t("buy")} · {t("coins", { count: boost.price })}
              </button>
              {have < boost.price && <p className="hint">{t("missing", { coins: t("coins", { count: boost.price - have }) })}</p>}
            </li>
          ))}
        </ul>
        <p className="hint">{t("noTimer")}</p>
      </section>

      <section>
        <h2>{t("how")}</h2>
        <dl className="earn">
          {([["howAnswer", COINS_ANSWER], ["howLesson", LESSON_BONUS.coins], ["howPractice", PRACTICE_BONUS.coins], ["howLevel", COINS_LEVEL]] as const).map(([k, n]) => (
            <div key={k}><dt>{t(k)}</dt><dd>+{t("coins", { count: n })}</dd></div>
          ))}
        </dl>
        <p className="hint">{t("onlyLearning")}</p>
        <p className="hint">{t("levelNote")}</p>
      </section>
    </>
  );
}
