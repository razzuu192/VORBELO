import "server-only";
import { createTranslator } from "next-intl";
import type { LangCode } from "@/core/languages";

/** Account texts for places outside a page, such as e-mails. */
export async function accountTexts(locale: LangCode) {
  const messages = (await import(`../../messages/${locale}.json`)).default as typeof import("../../messages/en.json");
  return createTranslator({ locale, messages, namespace: "account" });
}
