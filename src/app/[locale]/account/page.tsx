import { getTranslations } from "next-intl/server";
import { AccountPage } from "@/client/account-page";

export async function generateMetadata() {
  return { title: (await getTranslations("account"))("title"), robots: { index: false } };
}

export default function Page() {
  return <AccountPage />;
}
