"use client";

import { Star } from "lucide-react";
import { useEffect, useRef } from "react";
import { useSpeaking } from "./voice-engine";

// Everything here is decoration: the same news is always given in words nearby,
// so screen readers skip it.

// One outline for every mouth, so it can change shape instead of being swapped.
const MOUTH = {
  happy: "M24 35Q28 39 32 43Q36 39 40 35Q36 39 32 43Q28 39 24 35Z",
  cheer: "M22 34Q23 47 32 47Q41 47 42 34Q37 35 32 35Q27 35 22 34Z",
  oops: "M26 42Q28 38 32 38Q36 38 38 42Q36 38 32 38Q28 38 26 42Z",
};

/**
 * The logo's speech bubble as a living character, with the V as its smile. It
 * breathes, waves, watches the pointer, and moves its mouth while a voice speaks.
 */
export function Mascot({ mood = "happy", wave = false }: { mood?: keyof typeof MOUTH; wave?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const talking = useSpeaking();
  useEffect(() => {
    let rest: ReturnType<typeof setTimeout>;
    const watch = (e: PointerEvent) => {
      const el = svg.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
      const far = Math.hypot(x, y) || 1, reach = Math.min(1, far / 120) * 3;
      el.style.setProperty("--look-x", `${(x / far) * reach}px`);
      el.style.setProperty("--look-y", `${(y / far) * reach}px`);
      el.dataset.watching = "true";
      clearTimeout(rest);
      rest = setTimeout(() => { delete el.dataset.watching; }, 2500);
    };
    window.addEventListener("pointermove", watch, { passive: true });
    return () => { window.removeEventListener("pointermove", watch); clearTimeout(rest); };
  }, []);
  return (
    <svg ref={svg} className="mascot" data-mood={mood} data-wave={wave} data-talking={talking} viewBox="0 0 64 64" aria-hidden focusable="false">
      <g className="mascot-move">
        <path className="mascot-arm left" d="M8 36l-10 7" />
        <path className="mascot-arm right" d="M56 37l13-14" />
        <path className="mascot-body" d="M18 6h28a14 14 0 0 1 14 14v18a14 14 0 0 1-14 14H29L16.5 61.5A1.5 1.5 0 0 1 14 60.4V51.4A14 14 0 0 1 4 38V20A14 14 0 0 1 18 6z" />
        <circle className="mascot-dot" cx="52" cy="9" r="6" />
        <g className="mascot-open"><g className="mascot-eyes">
          <circle cx="21" cy="23" r="6.5" /><circle cx="43" cy="23" r="6.5" />
          <g className="mascot-watch"><g className="mascot-look"><circle cx="21" cy="23" r="3.2" /><circle cx="43" cy="23" r="3.2" /></g></g>
        </g></g>
        <path className="mascot-glad" d="M16 26q5-8 10 0M38 26q5-8 10 0" />
        <path className="mascot-mouth" d={MOUTH[mood]} />
      </g>
    </svg>
  );
}

/** Drawn with CSS, so the picture never becomes part of the text it stands next to. */
export function Picture({ of, className = "" }: { of: string | undefined; className?: string }) {
  return of ? <span className={`picture ${className}`} data-picture={of} aria-hidden /> : null;
}

export const starsFor = (score: number) => (score >= 90 ? 3 : score >= 60 ? 2 : 1);

/** One star for finishing, up to three for few mistakes. */
export function Stars({ score, big = false }: { score: number; big?: boolean }) {
  return <span className={big ? "stars big" : "stars"} aria-hidden>{[1, 2, 3].map((n) => <Star key={n} data-on={n <= starsFor(score)} />)}</span>;
}

export function Confetti() {
  return <span className="confetti" aria-hidden>{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ insetInlineStart: `${(i * 37 + 5) % 100}%`, animationDelay: `${(i % 8) * 0.09}s`, rotate: `${i * 47}deg` }} />)}</span>;
}
