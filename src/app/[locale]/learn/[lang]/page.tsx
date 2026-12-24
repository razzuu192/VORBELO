import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Course } from "@/client/course";
import { isLang } from "@/core/languages";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("learn") };
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Course target={lang} />;
}
