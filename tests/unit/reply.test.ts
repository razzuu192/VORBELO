import { describe, expect, it } from "vitest";
import { parseReply, speechChunks } from "@/core/reply";

describe("AI replies", () => {
  it("separates languages and hides the marks", () => {
    expect(parseReply("<speak/>\n<en>Hello</en> înseamnă salut.")).toEqual({
      speak: true, text: "Hello înseamnă salut.",
      parts: [{ text: "Hello", lang: "en" }, { text: " înseamnă salut." }],
    });
  });
  it("never shows half a mark while the reply is arriving", () => {
    const whole = "<speak/>Spui <es>Hola</es> dimineața.";
    for (let i = 0; i <= whole.length; i++) expect(parseReply(whole.slice(0, i)).text).not.toMatch(/[<>]/);
  });
  it("leaves other markup and comparisons as text", () => {
    expect(parseReply("<b>x</b> 3 < 5").text).toBe("<b>x</b> 3 < 5");
  });
  it("cuts long speech without losing words", () => {
    const text = "Una frase corta. ".repeat(30) + "palabra ".repeat(60);
    const chunks = speechChunks(text, 180);
    expect(Math.max(...chunks.map((c) => c.length))).toBeLessThanOrEqual(180);
    expect(chunks.join(" ").split(/\s+/)).toEqual(text.trim().split(/\s+/));
    expect(speechChunks(" , … ", 180)).toEqual([]);
  });
});
