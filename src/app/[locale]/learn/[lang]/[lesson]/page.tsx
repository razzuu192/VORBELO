import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { LessonView } from "@/client/lesson";
import { getLesson } from "@/core/content";
import { isLang } from "@/core/languages";

type Props = { params: Promise<{ lang: string; lesson: string }> };

export async function generateMetadata({ params }: Props) {
  const lesson = getLesson((await params).lesson);
  return lesson ? { title: (await getTranslations("lessons"))(`${lesson.id}.title`) } : {};
}

export default async function Page({ params }: Props) {
  const { lang, lesson } = await params;
  const found = getLesson(lesson);
  if (!isLang(lang) || !found) notFound();
  return <LessonView key={`${lang}/${found.id}`} target={lang} id={found.id} />;
}
