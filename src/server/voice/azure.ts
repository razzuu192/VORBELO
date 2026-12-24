import type { Pronunciation, Transcript, VoiceProvider } from "./types";

const escapeXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);

export function buildSsml(text: string, locale: string, voice: string, slow: boolean, pitch = 0): string {
  const body = escapeXml(text);
  const prosody = [slow && 'rate="-35%"', pitch && `pitch="${pitch > 0 ? "+" : ""}${pitch}%"`].filter(Boolean).join(" ");
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${voice}">${prosody ? `<prosody ${prosody}>${body}</prosody>` : body}</voice></speak>`;
}

export interface AzureResult {
  RecognitionStatus: string;
  DisplayText?: string;
  NBest?: {
    Display: string;
    AccuracyScore?: number; FluencyScore?: number; CompletenessScore?: number; PronScore?: number;
    Words?: { Word: string; AccuracyScore?: number; ErrorType?: string }[];
  }[];
}

const ERRORS: Record<string, Pronunciation["words"][number]["error"]> = {
  Omission: "omission", Insertion: "insertion", Mispronunciation: "mispronunciation",
};

export function parseResult(r: AzureResult): Transcript | null {
  const best = r.NBest?.[0];
  const text = best?.Display ?? r.DisplayText ?? "";
  if (r.RecognitionStatus !== "Success" || !text.trim()) return null;
  if (best?.PronScore === undefined) return { text };
  return {
    text,
    pronunciation: {
      overall: Math.round(best.PronScore),
      accuracy: Math.round(best.AccuracyScore ?? 0),
      fluency: Math.round(best.FluencyScore ?? 0),
      completeness: Math.round(best.CompletenessScore ?? 0),
      words: (best.Words ?? []).map((w) => ({ word: w.Word, score: Math.round(w.AccuracyScore ?? 0), error: ERRORS[w.ErrorType ?? ""] ?? "none" })),
    },
  };
}

/** Azure AI Speech: synthesis, recognition and pronunciation assessment over REST. Server only. */
export class AzureVoice implements VoiceProvider {
  readonly company = "Microsoft Azure Speech";
  constructor(private readonly key: string, private readonly region: string) {
    if (!/^[a-z0-9]+$/.test(region)) throw new Error("AZURE_SPEECH_REGION is not a region name");
  }

  async speak({ text, locale, voice, slow, pitch }: Parameters<VoiceProvider["speak"]>[0]) {
    const res = await fetch(`https://${this.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": this.key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "lingua",
      },
      body: buildSsml(text, locale, voice, slow, pitch),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Azure speech synthesis answered ${res.status}`);
    return res.arrayBuffer();
  }

  async listen({ wav, locale, reference }: { wav: Uint8Array<ArrayBuffer>; locale: string; reference?: string }) {
    const url = `https://${this.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${locale}&format=detailed`;
    const headers: Record<string, string> = {
      "Ocp-Apim-Subscription-Key": this.key,
      "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
      Accept: "application/json",
    };
    if (reference) {
      headers["Pronunciation-Assessment"] = Buffer.from(
        JSON.stringify({ ReferenceText: reference, GradingSystem: "HundredMark", Granularity: "Word", Dimension: "Comprehensive", EnableMiscue: "True" }),
      ).toString("base64");
    }
    const res = await fetch(url, { method: "POST", headers, body: wav, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`Azure speech recognition answered ${res.status}`);
    return parseResult((await res.json()) as AzureResult);
  }
}
