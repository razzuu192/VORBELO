import { getTranslations } from "next-intl/server";
import { ProgressPage } from "@/client/progress-page";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("progress") };
}

export default function Page() {
  return <ProgressPage />;
}
