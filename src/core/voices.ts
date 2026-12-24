/** The voices a learner can choose from, whichever company or device does the speaking. */
export const STYLES = {
  femaleHigh: { gender: "female", pitch: 1.35 },
  female: { gender: "female", pitch: 1.1 },
  femaleLow: { gender: "female", pitch: 0.85 },
  maleHigh: { gender: "male", pitch: 1.3 },
  male: { gender: "male", pitch: 1.05 },
  maleLow: { gender: "male", pitch: 0.75 },
} as const;

export type Gender = "female" | "male";
export type StyleId = keyof typeof STYLES;
export const STYLE_IDS = Object.keys(STYLES) as [StyleId, ...StyleId[]];

/** Speech services take pitch as a percentage, and need a smaller change for the same effect. */
export const pitchPercent = (id: StyleId) => Math.round((STYLES[id].pitch - 1) * 50);

/** The parts of the browser's SpeechSynthesisVoice that matter here. */
export interface DeviceVoice { name: string; lang: string; localService: boolean; voiceURI: string }

// Browsers do not say whether a voice is male or female; only its name tells.
const words = (list: string) => new RegExp(`(^|[^\\p{L}])(${list.trim().split(/\s+/).join("|")})(?=$|[^\\p{L}]|Neural|Multilingual)`, "iu");
const FEMALE = words(`
  female zira hazel susan linda catherine heera jenny aria ana michelle sonia libby maisie emma ava natasha clara
  helena laura elvira sabina dalia paloma hortense julie caroline denise eloise vivienne sylvie hedda katja amala
  seraphina ingrid elsa isabella maria heloisa francisca thalita raquel paulina zofia emel haruka ayumi sayaka nanami
  heami sunhi huihui yaoyao xiaoxiao xiaoyi hoda salma zariyah irina svetlana colette fenna dena alina
  samantha karen moira tessa victoria allison kate serena martha nicky monica mónica marisol amelie amélie audrey
  aurelie aurélie anna petra alice federica joana luciana catarina zosia ewa yelda kyoko o-ren yuna ting-ting tingting
  yu-shu laila milena katya ellen claire ioana`);
const MALE = words(`
  male david mark guy george ryan thomas james ravi pablo raul alvaro jorge paul henri claude antoine jean stefan conrad
  michael jonas karsten cosimo diego helder duarte daniel antonio adam marek tolga ahmet ichiro keita injoon hyunsu
  kangkang yunxi yunyang yunjian naayf shakir hamed pavel dmitry frank maarten bart arnaud andrei emil christopher eric
  roger steffan andrew brian florian remy giuseppe connor liam william
  alex fred oliver arthur aaron rishi juan nicolas jacques markus martin yannick luca felipe joaquim krzysztof cem otoya
  hattori li-mu majed maged tarik yuri xander gordon carlos`);
/** Joke voices that some computers list among the real ones. */
const NOVELTY = words(`albert bad bahh bells boing bubbles cellos good jester organ superstar trinoids whisper wobble zarvox
  eddy flo grandma grandpa reed rocko sandy shelley junior kathy ralph fred`);

export function genderOf({ name }: DeviceVoice): Gender | null {
  if (FEMALE.test(name)) return "female";
  if (MALE.test(name)) return "male";
  return /^google /i.test(name) ? "female" : null; // Google marks only its male voices.
}

const tag = (v: DeviceVoice) => v.lang.replace("_", "-").toLowerCase();

/** Every voice that speaks this language, joke voices last. */
export function voicesFor<V extends DeviceVoice>(all: readonly V[], lang: string): V[] {
  return all
    .filter((v) => tag(v) === lang || tag(v).startsWith(`${lang}-`))
    .sort((a, b) => Number(NOVELTY.test(a.name)) - Number(NOVELTY.test(b.name)));
}

/**
 * Finds the best voice for a style and the pitch to use with it. If the device
 * has no voice of that gender, the pitch moves further to come closer to it.
 * `offline` is for long or private text: online voices send the text to the
 * browser's maker, and some stop after about 15 seconds.
 */
export function pickVoice<V extends DeviceVoice>(all: readonly V[], lang: string, locale: string, style: StyleId, offline = false): { voice: V; pitch: number } | undefined {
  const { gender, pitch } = STYLES[style];
  const rank = (v: V) => {
    const g = genderOf(v);
    const natural = /google|natural|neural|premium|enhanced|siri/i.test(v.name);
    return (NOVELTY.test(v.name) ? 100 : 0) + (offline && !v.localService ? 50 : 0) + (g === gender ? 0 : g ? 20 : 10)
      + (tag(v) === locale.toLowerCase() ? 0 : 4) + (natural ? 0 : 2) + (v.localService ? 0 : 1);
  };
  const voice = voicesFor(all, lang).sort((a, b) => rank(a) - rank(b))[0];
  if (!voice) return undefined;
  const found = genderOf(voice);
  const shift = !found || found === gender ? 0 : gender === "female" ? 0.35 : -0.35;
  return { voice, pitch: Math.round((pitch + shift) * 100) / 100 };
}
