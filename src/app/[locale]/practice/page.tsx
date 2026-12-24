import { getTranslations } from "next-intl/server";
import { PracticeIndex } from "@/client/practice";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("practice") };
}

export default function Page() {
  return <PracticeIndex />;
}
