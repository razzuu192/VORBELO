import { MAX_SECONDS, SAMPLE_RATE } from "@/core/wav";

export const MAX_WAV_BYTES = 44 + SAMPLE_RATE * 2 * (MAX_SECONDS + 1);

/** Accepts only what our recorder produces: 16 kHz, 16-bit, mono PCM WAV. */
export function isRecording(b: Uint8Array): boolean {
  if (b.byteLength < 44 + SAMPLE_RATE / 5 || b.byteLength > MAX_WAV_BYTES) return false;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const tag = (o: number) => String.fromCharCode(...b.subarray(o, o + 4));
  return (
    tag(0) === "RIFF" && tag(8) === "WAVE" && tag(12) === "fmt " && tag(36) === "data" &&
    v.getUint16(20, true) === 1 && v.getUint16(22, true) === 1 &&
    v.getUint32(24, true) === SAMPLE_RATE && v.getUint16(34, true) === 16
  );
}
