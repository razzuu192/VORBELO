import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { en } from "@/content/legal/en";
import { ro } from "@/content/legal/ro";
import { LEGAL_DOCS, LEGAL_UPDATED, type LegalDoc } from "@/content/legal/types";
import { env } from "@/server/env";

type Props = { params: Promise<{ doc: string }> };
const isDoc = (d: string): d is LegalDoc => (LEGAL_DOCS as readonly string[]).includes(d);

export async function generateMetadata({ params }: Props) {
  const { doc } = await params;
  return isDoc(doc) ? { title: (await getTranslations("legal"))(doc) } : {};
}

export default async function Page({ params }: Props) {
  const { doc } = await params;
  if (!isDoc(doc)) notFound();
  const t = await getTranslations("legal");
  const format = await getFormatter();
  const own = (await getLocale()) === "ro";
  const text = (own ? ro : en)[doc];
  const inEnglish = !own && (await getLocale()) !== "en";
  return (
    <article className="prose">
      <h1>{t(doc)}</h1>
      {!env.legal.approved && <p className="notice"><strong>{t("draft")}</strong></p>}
      {inEnglish && <p className="notice">{t("englishOnly")}</p>}
      <p className="hint">{t("updated", { date: format.dateTime(new Date(LEGAL_UPDATED), { dateStyle: "long" }) })}</p>
      <div lang={own ? "ro" : "en"} dir="ltr">{render(text)}</div>
    </article>
  );
}

function render(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) out.push(<ul key={out.length}>{items.map((i, n) => <li key={n}>{fill(i)}</li>)}</ul>);
    items = [];
  };
  for (const line of text.trim().split("\n")) {
    if (line.startsWith("- ")) { items.push(line.slice(2)); continue; }
    flush();
    if (line.startsWith("## ")) out.push(<h2 key={out.length}>{line.slice(3)}</h2>);
    else if (line.trim()) out.push(<p key={out.length}>{fill(line)}</p>);
  }
  flush();
  return out;
}

/** Fills {{placeholders}}. A missing value is shown as missing, never invented. */
function fill(line: string): ReactNode {
  const values: Record<string, string | boolean | undefined> = env.legal;
  return line.split(/\{\{(\w+)\}\}/).map((part, i) => {
    if (i % 2 === 0) return part;
    const value = values[part];
    return <Fragment key={i}>{value || <span className="todo">[OWNER ACTION REQUIRED: {part}]</span>}</Fragment>;
  });
}
