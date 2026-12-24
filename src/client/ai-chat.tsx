"use client";

import { Flag, SendHorizontal, Square, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ConceptId, LessonId } from "@/core/content";
import type { LangCode } from "@/core/languages";
import { knownWords } from "@/core/progress";
import { api } from "./api";
import { useApp, useLanguageName } from "./app-context";
import { progressStore, usePrefs } from "./store";
import { Dialog, useErrorText } from "./ui";
import { MicButton, PlayText, useCanSpeak } from "./voice";
import { speakText, stopSpeaking } from "./voice-engine";

interface Turn { id: number; role: "user" | "assistant"; content: string; state?: "streaming" | "refused" | "failed" }

const REASONS = ["inaccurate", "inappropriate", "harmful"] as const;

/**
 * Vorbelo AI. Used on its own page and inside lessons. The conversation lives in
 * memory only: it is gone when the page closes and is never saved on our side.
 */
export function AiChat({ target, lesson, concept, ask, compact }: { target: LangCode; lesson?: LessonId; concept?: ConceptId; ask?: { id: number; text: string }; compact?: boolean }) {
  const t = useTranslations("ai");
  const v = useTranslations("voice");
  const ui = useLocale();
  const name = useLanguageName();
  const { caps, requireAdult } = useApp();
  const prefs = usePrefs();
  const errorText = useErrorText();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [aloud, setAloud] = useState(false);
  const [reporting, setReporting] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const counter = useRef(0);
  const canSpeakUi = useCanSpeak(ui);
  const history = useRef<Turn[]>([]);

  const update = useCallback((next: Turn[]) => { history.current = next; setTurns(next); }, []);

  useEffect(() => () => { abort.current?.abort(); stopSpeaking(); }, []);
  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [turns]);

  const send = useCallback(async (text: string) => {
    const content = text.trim().slice(0, 4000);
    if (!content || abort.current || !(await requireAdult())) return;
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setError("");
    setDraft("");
    const before = history.current.filter((turn) => turn.content && !turn.state);
    const question: Turn = { id: ++counter.current, role: "user", content };
    const reply: Turn = { id: ++counter.current, role: "assistant", content: "", state: "streaming" };
    const show = (patch: Partial<Turn>) => { Object.assign(reply, patch); update([...before, question, { ...reply }]); };
    show({});
    // The newest turns only, starting with a question.
    let recent = [...before, question].slice(-19);
    if (recent[0]?.role !== "user") recent = recent.slice(1);
    try {
      const res = await api("/api/ai/chat", {
        method: "POST",
        signal: controller.signal,
        body: { ui, target, lesson, concept, known: knownWords(progressStore.get(), target), turns: recent.map(({ role, content }) => ({ role, content: content.slice(0, 4000) })) },
      });
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finish: string | undefined;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        for (const line of lines) {
          const event = JSON.parse(line) as { text?: string; end?: string };
          if (event.text) show({ content: reply.content + event.text });
          if (event.end) finish = event.end;
        }
      }
      if (finish === "refused") show({ content: "", state: "refused" });
      else if (finish === "complete" || finish === "length") {
        show({ state: undefined });
        if (aloud) speakText(reply.content, ui, { server: caps.voice }).catch(() => {});
      } else throw new Error("incomplete");
    } catch (e) {
      if (controller.signal.aborted) {
        if (reply.content) show({ state: undefined });
        else update(before);
      } else {
        // Give the question back so nothing typed is lost.
        update(before);
        setDraft(content);
        setError(errorText(e));
      }
    } finally {
      abort.current = null;
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- errorText is rebuilt on every render
  }, [aloud, caps.voice, concept, lesson, requireAdult, target, ui, update]);

  // A question handed over from an exercise ("Why?") is sent once.
  const asked = useRef(0);
  useEffect(() => {
    if (!ask || asked.current === ask.id || !caps.ai) return;
    asked.current = ask.id;
    void send(ask.text);
  }, [ask, caps.ai, send]);

  if (!caps.ai) return <p className="notice">{t("notConfigured")}</p>;

  const suggestions = lesson ? [t("s1"), t("s2"), t("s4")] : [t("s3"), t("s2"), t("s4")];

  return (
    <div className={compact ? "chat compact" : "chat"}>
      <p className="notice">{t("notice")} {t("privacy", { provider: caps.ai })}</p>
      <div className="turns" role="log" aria-busy={busy}>
        {turns.map((turn) => (
          <article key={turn.id} className={`turn ${turn.role}`}>
            <h3>{turn.role === "user" ? t("you") : t("title")}</h3>
            {/* Direction follows the text, since replies mix languages. */}
            <p dir="auto">{turn.state === "refused" ? t("refused", { language: name(target) }) : turn.content || t("thinking")}</p>
            {turn.role === "assistant" && turn.content && !turn.state && (
              <div className="row">
                <PlayText text={turn.content} lang={ui} label={t("listen")} />
                <button type="button" className="btn small" onClick={() => setReporting(turn.content)}><Flag aria-hidden />{t("report")}</button>
              </div>
            )}
          </article>
        ))}
        <div ref={end} />
      </div>
      {turns.length === 0 && (
        <div className="suggestions">
          {suggestions.map((s) => <button key={s} type="button" className="btn small" onClick={() => void send(s)}>{s}</button>)}
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(draft); }}>
        <label className="sr-only" htmlFor={`ai-${compact ? "lesson" : "page"}`}>{t("placeholder", { language: name(target) })}</label>
        <textarea
          id={`ai-${compact ? "lesson" : "page"}`}
          rows={2}
          maxLength={4000}
          value={draft}
          dir="auto"
          placeholder={t("placeholder", { language: name(target) })}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Leave Enter alone while composing Japanese, Chinese or Korean.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(draft); }
          }}
        />
        {busy
          ? <button type="button" className="icon-btn" onClick={() => abort.current?.abort()} aria-label={t("stop")}><Square aria-hidden /></button>
          : <button type="submit" className="icon-btn" disabled={!draft.trim()} aria-label={t("send")}><SendHorizontal aria-hidden /></button>}
      </form>
      <div className="row chat-tools">
        {prefs.mic && <MicButton lang={target} onResult={(r) => setDraft((d) => (d ? `${d} ${r.text}` : r.text))} />}
        {canSpeakUi && (
          <label className="check"><input type="checkbox" checked={aloud} onChange={(e) => { setAloud(e.target.checked); if (!e.target.checked) stopSpeaking(); }} />{t("speakReplies")}</label>
        )}
        {turns.length > 0 && !busy && <button type="button" className="btn small" onClick={() => { stopSpeaking(); update([]); }}><Trash2 aria-hidden />{t("clear")}</button>}
      </div>
      <span className="sr-only" role="status">{busy ? v("processing") : ""}</span>
      {reporting && <ReportDialog reply={reporting} target={target} onClose={() => setReporting(null)} />}
    </div>
  );
}

function ReportDialog({ reply, target, onClose }: { reply: string; target: LangCode; onClose(): void }) {
  const t = useTranslations("ai");
  const errorText = useErrorText();
  const [result, setResult] = useState("");
  const [failed, setFailed] = useState("");
  const send = async (reason: (typeof REASONS)[number]) => {
    try {
      const res = await api("/api/ai/report", { method: "POST", body: { reason, reply, language: target } });
      setResult(((await res.json()) as { id: string }).id);
    } catch (e) {
      setFailed(errorText(e));
    }
  };
  return (
    <Dialog title={t("reportTitle")} onClose={onClose}>
      {result ? <p role="status">{t("reportSent", { id: result })}</p> : (
        <>
          <p>{t("reportWhy")}</p>
          <div className="stack">{REASONS.map((r) => <button key={r} className="btn" onClick={() => void send(r)}>{t(`reasons.${r}`)}</button>)}</div>
          <p className="hint">{t("reportNote")}</p>
          {failed && <p role="alert" className="error">{failed}</p>}
        </>
      )}
    </Dialog>
  );
}
