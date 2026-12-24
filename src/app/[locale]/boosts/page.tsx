import { getTranslations } from "next-intl/server";
import { BoostsPage } from "@/client/rewards";

export async function generateMetadata() {
  return { title: (await getTranslations("rewards"))("title") };
}

export default function Page() {
  return <BoostsPage />;
}
