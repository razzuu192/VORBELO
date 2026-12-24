"use client";

import { ArrowRight, Play } from "lucide-react";
import Image from "next/image";
import type { SyntheticEvent } from "react";
import { VIDEOS } from "@/content/videos";
import { Link } from "@/i18n/navigation";
import { useLanguageName } from "./app-context";

// The videos are in Romanian and appear only there, so their page has no translations.

/** Two videos at once would only be noise. */
const pauseOthers = (e: SyntheticEvent<HTMLVideoElement>) =>
  document.querySelectorAll("video").forEach((v) => { if (v !== e.currentTarget) v.pause(); });

export function VideosPage() {
  const name = useLanguageName();
  return (
    <div>
      <h1>Videoclipuri</h1>
      <p className="lead">Lecții scurte, de câte un sfert de minut. Au doar muzică și text, fără voce.</p>
      <ul className="videos">
        {VIDEOS.map((v) => (
          <li key={v.id}>
            <h2>{v.title}</h2>
            <video controls playsInline preload="none" width={720} height={1280} poster={`/videos/${v.id}.jpg`} src={`/videos/${v.id}.mp4`} aria-label={v.title} onPlay={pauseOthers} />
            <details>
              <summary>Ce scrie în videoclip</summary>
              {v.note && <p>{v.note}</p>}
              <dl>{v.words.map(([word, lang, means]) => <div key={word}><dt lang={lang}>{word}</dt><dd>{means}</dd></div>)}</dl>
            </details>
            {v.lang && <Link className="btn small" href={`/learn/${v.lang}`}>Învață {name(v.lang)}<ArrowRight aria-hidden className="flip" /></Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A few covers on the home page. The videos themselves load only when played. */
export function VideoTeaser() {
  return (
    <section aria-labelledby="videos">
      <h2 id="videos">Videoclipuri scurte</h2>
      <Link className="video-teaser" href="/videos">
        <span className="video-covers">
          {VIDEOS.slice(0, 4).map((v) => <span key={v.id}><Image unoptimized src={`/videos/${v.id}.jpg`} alt="" width={720} height={1280} /><Play aria-hidden /></span>)}
        </span>
        <span className="btn">Vezi toate videoclipurile<ArrowRight aria-hidden className="flip" /></span>
      </Link>
    </section>
  );
}
