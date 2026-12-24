import { getTranslations } from "next-intl/server";
import { LearnIndex } from "@/client/course";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("learn") };
}

export default function Page() {
  return <LearnIndex />;
}
