import type { Metadata } from "next";
import { VideosPage } from "@/client/videos";
import type { LangCode } from "@/core/languages";
import { redirect } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Videoclipuri" };

type Props = { params: Promise<{ locale: string }> };

/** The videos are in Romanian. Switching the interface language here leads home. */
export default async function Page({ params }: Props) {
  const { locale } = await params;
  if (locale !== "ro") redirect({ href: "/", locale: locale as LangCode });
  return <VideosPage />;
}
