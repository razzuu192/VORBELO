export interface Pronunciation {
  /** 0-100, from a dedicated pronunciation-assessment model. */
  overall: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  words: { word: string; score: number; error: "none" | "omission" | "insertion" | "mispronunciation" }[];
}

export interface Transcript {
  text: string;
  pronunciation?: Pronunciation;
}

/** Implement this to add another speech company. */
export interface VoiceProvider {
  readonly company: string;
  /** Returns MP3 audio. Pitch is a change in percent. */
  speak(input: { text: string; locale: string; voice: string; slow: boolean; pitch: number }): Promise<ArrayBuffer>;
  /** Takes 16 kHz mono PCM WAV. With a reference text it also assesses pronunciation. */
  listen(input: { wav: Uint8Array<ArrayBuffer>; locale: string; reference?: string }): Promise<Transcript | null>;
}
