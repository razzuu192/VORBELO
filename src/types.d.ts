import type { LangCode } from "./core/languages";
import type messages from "../messages/en.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: LangCode;
    Messages: typeof messages;
  }
}
