import type { Gender } from "./voices";

/**
 * The languages Vorbelo knows about. The same list serves two independent
 * settings: the interface language and the learning language.
 *
 * To add one: add a row here, a phrase file in core/content/phrases, notes in
 * core/content/notes.ts and a messages/<code>.json file. Tests check the rest.
 */
export const LANGUAGES = [
  { code: "ro", name: "Română", english: "Romanian", glyph: "Ș", dir: "ltr", voices: [["ro-RO", "România", "ro-RO-AlinaNeural", "ro-RO-EmilNeural"]] },
  { code: "en", name: "English", english: "English", glyph: "W", dir: "ltr", voices: [["en-GB", "United Kingdom", "en-GB-SoniaNeural", "en-GB-RyanNeural"], ["en-US", "United States", "en-US-JennyNeural", "en-US-GuyNeural"]] },
  { code: "es", name: "Español", english: "Spanish", glyph: "Ñ", dir: "ltr", voices: [["es-ES", "España", "es-ES-ElviraNeural", "es-ES-AlvaroNeural"], ["es-MX", "México", "es-MX-DaliaNeural", "es-MX-JorgeNeural"]] },
  { code: "fr", name: "Français", english: "French", glyph: "Ç", dir: "ltr", voices: [["fr-FR", "France", "fr-FR-DeniseNeural", "fr-FR-HenriNeural"], ["fr-CA", "Canada", "fr-CA-SylvieNeural", "fr-CA-JeanNeural"]] },
  { code: "de", name: "Deutsch", english: "German", glyph: "ß", dir: "ltr", voices: [["de-DE", "Deutschland", "de-DE-KatjaNeural", "de-DE-ConradNeural"], ["de-AT", "Österreich", "de-AT-IngridNeural", "de-AT-JonasNeural"]] },
  { code: "it", name: "Italiano", english: "Italian", glyph: "È", dir: "ltr", voices: [["it-IT", "Italia", "it-IT-ElsaNeural", "it-IT-DiegoNeural"]] },
  { code: "pt", name: "Português", english: "Portuguese", glyph: "Ã", dir: "ltr", voices: [["pt-PT", "Portugal", "pt-PT-RaquelNeural", "pt-PT-DuarteNeural"], ["pt-BR", "Brasil", "pt-BR-FranciscaNeural", "pt-BR-AntonioNeural"]] },
  { code: "pl", name: "Polski", english: "Polish", glyph: "Ł", dir: "ltr", voices: [["pl-PL", "Polska", "pl-PL-ZofiaNeural", "pl-PL-MarekNeural"]] },
  { code: "tr", name: "Türkçe", english: "Turkish", glyph: "Ğ", dir: "ltr", voices: [["tr-TR", "Türkiye", "tr-TR-EmelNeural", "tr-TR-AhmetNeural"]] },
  { code: "ja", name: "日本語", english: "Japanese", glyph: "あ", dir: "ltr", voices: [["ja-JP", "日本", "ja-JP-NanamiNeural", "ja-JP-KeitaNeural"]] },
  { code: "ko", name: "한국어", english: "Korean", glyph: "한", dir: "ltr", voices: [["ko-KR", "대한민국", "ko-KR-SunHiNeural", "ko-KR-InJoonNeural"]] },
  { code: "zh", name: "中文", english: "Chinese", glyph: "字", dir: "ltr", voices: [["zh-CN", "普通话", "zh-CN-XiaoxiaoNeural", "zh-CN-YunxiNeural"]] },
  { code: "ar", name: "العربية", english: "Arabic", glyph: "ض", dir: "rtl", voices: [["ar-SA", "السعودية", "ar-SA-ZariyahNeural", "ar-SA-HamedNeural"], ["ar-EG", "مصر", "ar-EG-SalmaNeural", "ar-EG-ShakirNeural"]] },
  { code: "ru", name: "Русский", english: "Russian", glyph: "Я", dir: "ltr", voices: [["ru-RU", "Россия", "ru-RU-SvetlanaNeural", "ru-RU-DmitryNeural"]] },
  { code: "nl", name: "Nederlands", english: "Dutch", glyph: "Ĳ", dir: "ltr", voices: [["nl-NL", "Nederland", "nl-NL-ColetteNeural", "nl-NL-MaartenNeural"], ["nl-BE", "België", "nl-BE-DenaNeural", "nl-BE-ArnaudNeural"]] },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];
export type Language = (typeof LANGUAGES)[number];

export const LANG_CODES = LANGUAGES.map((l) => l.code) as unknown as readonly [LangCode, ...LangCode[]];

export function isLang(value: unknown): value is LangCode {
  return typeof value === "string" && (LANG_CODES as readonly string[]).includes(value);
}

export function getLanguage(code: LangCode): Language {
  return LANGUAGES.find((l) => l.code === code)!;
}

/** Languages written without spaces: content marks word boundaries with spaces. */
export const UNSPACED: ReadonlySet<LangCode> = new Set<LangCode>(["ja", "zh"]);

/** Resolves a requested accent to a supported one, falling back to the first. */
export function resolveVoice(code: LangCode, accent?: string | null, gender: Gender = "female") {
  const voices = getLanguage(code).voices as readonly (readonly [string, string, string, string])[];
  const [locale, label, female, male] = voices.find((v) => v[0] === accent) ?? voices[0]!;
  return { locale, label, voice: gender === "male" ? male : female };
}

export function searchLanguages(query: string): Language[] {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = fold(query.trim());
  if (!q) return [...LANGUAGES];
  return LANGUAGES.filter((l) => [l.name, l.english, l.code].some((s) => fold(s).includes(q)));
}
