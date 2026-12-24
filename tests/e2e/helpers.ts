import { expect, test as base, type Page } from "@playwright/test";
import { CONCEPT_IDS, getPhrase, type ConceptId } from "../../src/core/content";
import type { LangCode } from "../../src/core/languages";

const randomIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 250) + 1).join(".")}`;

/** Every test looks like a different visitor, fails on page errors, and has no device voices. */
export const test = base.extend<{ problems: string[] }>({
  extraHTTPHeaders: async ({}, provide) => { await provide({ "x-forwarded-for": randomIp() }); },
  problems: [async ({ context, baseURL }, provide) => {
    const problems: string[] = [];
    // Most tests start past the sign-in screen; it has its own tests.
    await context.addCookies([{ name: "lingua_welcome", value: "1", url: baseURL! }]);
    await context.addInitScript(() => {
      const w = window as unknown as { micCalls: number };
      w.micCalls = 0;
      if (window.speechSynthesis) speechSynthesis.getVoices = () => [];
      const open = navigator.mediaDevices?.getUserMedia.bind(navigator.mediaDevices);
      if (open) navigator.mediaDevices.getUserMedia = (c) => { w.micCalls++; return open(c); };
    });
    context.on("page", (page) => page.on("pageerror", (e) => problems.push(e.message)));
    // Blocked scripts and hydration mismatches arrive as console errors.
    context.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_INTERNET/.test(m.text())) problems.push(m.text()); });
    await provide(problems);
    expect(problems, "errors in the browser").toEqual([]);
  }, { auto: true }],
});
export { expect };

export const micCalls = (page: Page) => page.evaluate(() => (window as unknown as { micCalls: number }).micCalls);

export const readProgress = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("lingua:progress") ?? "null"));

/** Puts learning progress and preferences in place before the app starts. */
export async function seed(page: Page, { lang = "es", words = ["hello"] as ConceptId[], age = null as "adult" | "minor" | null, micConsent = false } = {}) {
  const progress = {
    v: 1, lessons: { [`${lang}/greetings`]: { best: 90, first: 1, last: 1 } },
    words: Object.fromEntries(words.map((w) => [`${lang}/${w}`, { box: 1, due: 1, at: 1 }])),
    days: {}, goal: { days: 3, at: 0 }, course: { lang, at: 1 },
  };
  const prefs = { device: "testdevice", age, audio: true, mic: true, micConsent, accents: {}, theme: "system", owner: null };
  await page.addInitScript(([p, q]) => {
    if (!localStorage.getItem("lingua:progress")) localStorage.setItem("lingua:progress", p!);
    if (!localStorage.getItem("lingua:prefs")) localStorage.setItem("lingua:prefs", q!);
  }, [JSON.stringify(progress), JSON.stringify(prefs)]);
}

const inTarget = (lang: LangCode, text: string) => CONCEPT_IDS.find((c) => getPhrase(lang, c).text === text)!;

/**
 * Answers exercises the way a learner would, by reading the screen, until the
 * end. Works with the English interface. Answers the first one wrong if asked.
 */
export async function solve(page: Page, target: LangCode, concepts: readonly ConceptId[], { firstWrong = false } = {}) {
  const byMeaning = (text: string) => concepts.find((c) => getPhrase("en", c).text === text)!;
  const seen = new Set<string>();
  let wrong = firstWrong;
  for (let i = 0; i < 80; i++) {
    const step = page.locator(".step");
    const done = page.locator(".finished");
    await expect(step.or(done)).toBeVisible();
    if (await done.isVisible()) return seen;
    const title = (await step.locator("h2").innerText()).trim();
    seen.add(title);
    if (wrong) {
      wrong = false;
      await step.getByRole("button", { name: "Skip" }).click();
      await expect(step.locator(".verdict")).toHaveAttribute("data-verdict", "wrong");
    } else {
      if (title === "What does this mean?") {
        const id = inTarget(target, (await step.locator(".prompt > span").first().innerText()).trim());
        await step.locator(".option", { hasText: getPhrase("en", id).text }).filter({ has: page.getByText(getPhrase("en", id).text, { exact: true }) }).click();
      } else if (title === "Choose the missing word") {
        const phrase = getPhrase(target, byMeaning((await step.locator(".gloss").innerText()).trim()));
        const at = await step.locator(".gap-line > span").evaluateAll((all) => all.findIndex((s) => s.className === "gap-slot"));
        await step.locator(".option").getByText(phrase.tokens[at]!, { exact: true }).click();
      } else if (title === "Put the words in order") {
        const phrase = getPhrase(target, byMeaning((await step.locator(".prompt").innerText()).trim()));
        for (const word of phrase.tokens) await step.locator("button.tile:enabled").getByText(word, { exact: true }).first().click();
      } else {
        const phrase = getPhrase(target, byMeaning((await step.locator(".prompt").innerText()).trim()));
        await step.locator("input").fill(phrase.text);
      }
      await step.getByRole("button", { name: "Check" }).click();
      await expect(step.locator(".verdict")).toHaveAttribute("data-verdict", "correct");
    }
    await step.getByRole("button", { name: "Continue" }).click();
  }
  throw new Error("The exercises never ended");
}

export async function register(page: Page, email: string, password = "correct horse battery") {
  await page.goto("/en/account");
  await page.getByRole("radio", { name: "Create account" }).check();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "16 or older" }).click();
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
}

export const newEmail = () => `learner-${Math.random().toString(36).slice(2, 10)}@lingua.test`;
