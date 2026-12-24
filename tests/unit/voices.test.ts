import { describe, expect, it } from "vitest";
import { genderOf, pickVoice, pitchPercent, STYLE_IDS, voicesFor } from "@/core/voices";

const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, voiceURI: name });
const DAVID = v("Microsoft David - English (United States)", "en-US");
const ZIRA = v("Microsoft Zira - English (United States)", "en-US");
const GOOGLE_ES = v("Google español", "es-ES", false);
const all = [v("Albert", "en-US"), DAVID, ZIRA, v("Google UK English Female", "en-GB", false), v("Google UK English Male", "en-GB", false), GOOGLE_ES, v("Unknown", "pl_PL")];

describe("voices", () => {
  it("tells male from female by name", () => {
    expect(genderOf(DAVID)).toBe("male");
    expect(genderOf(ZIRA)).toBe("female");
    expect(genderOf(GOOGLE_ES)).toBe("female");
    expect(genderOf(v("Google UK English Male", "en-GB"))).toBe("male");
    expect(genderOf(v("Microsoft AndrewMultilingual Online (Natural)", "en-US"))).toBe("male");
    expect(genderOf(v("Unknown", "pl"))).toBeNull();
  });
  it("does not start with the deep voice that happens to be first on the device", () => {
    expect(pickVoice([DAVID, ZIRA], "en", "en-GB", "female")?.voice).toBe(ZIRA);
    expect(pickVoice(all, "en", "en-GB", "female")?.voice.name).toBe("Google UK English Female");
    expect(pickVoice(all, "en", "en-GB", "maleLow")?.voice.name).toBe("Google UK English Male");
    expect(pickVoice(all, "en", "en-US", "male")?.voice).toBe(DAVID);
  });
  it("keeps long or private text on the device where possible", () => {
    expect(pickVoice(all, "en", "en-GB", "female", true)?.voice).toBe(ZIRA);
    expect(pickVoice(all, "es", "es-ES", "female", true)?.voice).toBe(GOOGLE_ES);
  });
  it("makes every style sound different even with a single voice", () => {
    const pitches = STYLE_IDS.map((s) => pickVoice([GOOGLE_ES], "es", "es-ES", s)!.pitch);
    expect(new Set(pitches).size).toBe(6);
    for (const p of pitches) { expect(p).toBeGreaterThanOrEqual(0.3); expect(p).toBeLessThanOrEqual(2); }
    expect(new Set(STYLE_IDS.map(pitchPercent)).size).toBeGreaterThanOrEqual(5);
  });
  it("finds voices by language, whatever the separator, with joke voices last", () => {
    expect(voicesFor(all, "pl").map((x) => x.name)).toEqual(["Unknown"]);
    expect(voicesFor(all, "en").at(-1)?.name).toBe("Albert");
    expect(pickVoice(all, "ja", "ja-JP", "female")).toBeUndefined();
  });
});
