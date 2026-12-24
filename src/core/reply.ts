import { LANG_CODES, type LangCode } from "./languages";

/** A piece of an AI reply. `lang` is set when it is not in the interface language. */
export interface ReplyPart { text: string; lang?: LangCode }

const TAG = new RegExp(`<(/?)(speak|${LANG_CODES.join("|")})\\s*/?>`, "gi");
/** The start of a tag that has not fully arrived yet. */
const UNFINISHED = /<\/?[a-z]{0,5}\s*\/?$/i;

/**
 * Vorbelo AI marks foreign words as <es>Hola</es>, so each language is read by
 * its own voice, and starts with <speak/> when the learner asked to hear
 * something. The marks are never shown. Any other markup stays plain text.
 */
export function parseReply(raw: string): { speak: boolean; parts: ReplyPart[]; text: string } {
  const source = raw.replace(UNFINISHED, "");
  const parts: ReplyPart[] = [];
  let speak = false, lang: LangCode | undefined, from = 0;
  const add = (text: string) => {
    if (!text) return;
    const last = parts.at(-1);
    if (last && last.lang === lang) last.text += text;
    else parts.push(lang ? { text, lang } : { text });
  };
  for (const m of source.matchAll(TAG)) {
    add(source.slice(from, m.index));
    from = m.index + m[0].length;
    const name = m[2]!.toLowerCase();
    if (name === "speak") speak = true;
    else lang = m[1] ? undefined : (name as LangCode);
  }
  add(source.slice(from));
  if (parts[0]) parts[0].text = parts[0].text.trimStart();
  const shown = parts.filter((p) => p.text);
  return { speak, parts: shown, text: shown.map((p) => p.text).join("") };
}

/** Cuts text at sentence ends, or at spaces, because some voices stop in the middle of long text. */
export function speechChunks(text: string, max: number): string[] {
  const chunks: string[] = [];
  for (const sentence of text.match(/[^.!?。！？؟\n]+[.!?。！？؟\n]*/gu) ?? []) {
    let rest = sentence.trim();
    if (!/[\p{L}\p{N}]/u.test(rest)) continue;
    const last = chunks.at(-1);
    if (last && last.length + rest.length < max) { chunks[chunks.length - 1] = `${last} ${rest}`; continue; }
    while (rest.length > max) {
      const space = rest.lastIndexOf(" ", max);
      const cut = space > 0 ? space : max;
      chunks.push(rest.slice(0, cut));
      rest = rest.slice(cut).trim();
    }
    if (rest) chunks.push(rest);
  }
  return chunks;
}
