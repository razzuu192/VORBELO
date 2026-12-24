import { getTranslations } from "next-intl/server";
import { AiPage } from "@/client/ai-page";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("ai") };
}

export default function Page() {
  return <AiPage />;
}
