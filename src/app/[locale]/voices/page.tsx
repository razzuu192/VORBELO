import { getTranslations } from "next-intl/server";
import { VoicesPage } from "@/client/voices-page";

export async function generateMetadata() {
  return { title: (await getTranslations("voices"))("title") };
}

export default function Page() {
  return <VoicesPage />;
}
