import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PracticeRun, type Mode } from "@/client/practice";

const MODES: readonly string[] = ["review", "mixed", "listening", "speaking"] satisfies Mode[];
type Props = { params: Promise<{ mode: string }> };

export async function generateMetadata({ params }: Props) {
  const { mode } = await params;
  return MODES.includes(mode) ? { title: (await getTranslations("practice"))(mode as Mode) } : {};
}

export default async function Page({ params }: Props) {
  const { mode } = await params;
  if (!MODES.includes(mode)) notFound();
  return <PracticeRun mode={mode as Mode} />;
}
