import { defineRouting } from "next-intl/routing";
import { LANG_CODES } from "@/core/languages";

export const routing = defineRouting({
  locales: LANG_CODES,
  defaultLocale: "en",
  // First visit: the browser's preferred language decides, never the country.
  localeDetection: true,
  localePrefix: "always",
  localeCookie: { name: "NEXT_LOCALE", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" },
});
