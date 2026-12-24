import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PracticeRun } from "@/client/practice";
import { CHAPTERS } from "@/core/content";
import { isLang } from "@/core/languages";

type Props = { params: Promise<{ lang: string; chapter: string }> };

export async function generateMetadata() {
  return { title: (await getTranslations("learn"))("assessment") };
}

export default async function Page({ params }: Props) {
  const { lang, chapter } = await params;
  const found = CHAPTERS.find((c) => c.id === chapter);
  if (!isLang(lang) || !found) notFound();
  return <PracticeRun mode="check" target={lang} chapter={found.id} />;
}
