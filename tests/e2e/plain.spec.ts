import { getLesson } from "../../src/core/content";
import { expect, micCalls, readProgress, seed, solve, test } from "./helpers";

const greetings = getLesson("greetings")!.concepts;

test.describe("languages", () => {
  test("first visit follows the browser's language", async ({ browser, baseURL }) => {
    for (const [locale, code] of [["ro-RO", "ro"], ["ja-JP", "ja"], ["ar-EG", "ar"], ["sv-SE", "en"]] as const) {
      const context = await browser.newContext({ locale, baseURL });
      const page = await context.newPage();
      await page.goto("/");
      await expect(page).toHaveURL(new RegExp(`/${code}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", code);
      await expect(page.locator("html")).toHaveAttribute("dir", code === "ar" ? "rtl" : "ltr");
      await context.close();
    }
  });

  test("interface and learning language change independently, and are remembered", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("searchbox").fill("jap");
    await page.getByRole("button", { name: "日本語" }).click();
    await expect(page).toHaveURL(/\/en\/learn\/ja$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Japanese course");

    await page.goto("/en/settings");
    await page.getByRole("button", { name: /Interface language/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Română" }).click();
    await expect(page).toHaveURL(/\/ro\/settings$/);
    await expect(page.getByRole("button", { name: "japoneză" })).toBeVisible();
    expect((await readProgress(page)).course.lang).toBe("ja");

    // Coming back to the bare address keeps the chosen interface language.
    await page.goto("/");
    await expect(page).toHaveURL(/\/ro$/);
  });

  test("a search without results says so", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("searchbox").fill("klingon");
    await expect(page.getByText("No language matches that search.")).toBeVisible();
  });
});

test.describe("learning without an account", () => {
  test("a full lesson, with a mistake, saves progress and never opens the microphone", async ({ page }) => {
    await page.goto("/en/learn/es/greetings");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Greetings");
    await page.getByRole("button", { name: "Hola", exact: false }).first().click();
    await expect(page.locator(".dialogue .gloss").first()).toHaveText("Hello");
    await page.getByRole("button", { name: "Start the exercises" }).click();
    const seen = await solve(page, "es", greetings, { firstWrong: true });
    expect([...seen].some((t) => t.startsWith("Write this in"))).toBe(true);
    await expect(page.getByRole("heading", { name: "Lesson complete" })).toBeVisible();
    const saved = await readProgress(page);
    expect(saved.lessons["es/greetings"].best).toBeLessThan(100);
    expect(saved.lessons["es/greetings"].best).toBeGreaterThan(50);
    expect(await micCalls(page)).toBe(0);

    await page.goto("/en/progress");
    await expect(page.locator("[data-earned=true]")).toContainText("First lesson");
    await page.getByLabel("Days per week").selectOption("5");
    await expect(page.getByText("1 of 5 days")).toBeVisible();
    await page.goto("/en/practice");
    await expect(page.getByRole("link", { name: /Review words/ })).toBeVisible();
  });

  test("a lesson works in a script without spaces and in a right-to-left one", async ({ page }) => {
    for (const lang of ["ja", "ar"] as const) {
      await page.goto(`/en/learn/${lang}/greetings`);
      await page.getByRole("button", { name: "Start the exercises" }).click();
      await solve(page, lang, greetings);
      await expect(page.getByText("100% right on the first try")).toBeVisible();
    }
  });

  test("coins from a lesson buy a boost, which doubles the next answers", async ({ page }) => {
    await page.goto("/en/learn/es/greetings");
    await page.getByRole("button", { name: "Start the exercises" }).click();
    await solve(page, "es", greetings);
    const shown = await page.locator(".result").innerText();
    const xp = Number(/\+(\d+) XP/.exec(shown)![1]), coins = Number(/\+(\d+) coins/.exec(shown)![1]);
    const saved = await readProgress(page);
    const [purse] = Object.values(saved.wallet) as { earned: number }[];
    expect(xp).toBe((purse!.earned - 10) * 2 + 20);
    // The number shown includes what a new level brings.
    expect(coins).toBe(purse!.earned + (xp >= 100 ? 20 : 0));

    await page.getByRole("link", { name: "Boosts" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Boosts");
    await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem("lingua:progress")!);
      for (const w of Object.values(p.wallet) as { earned: number }[]) w.earned = 40;
      p.days = {};
      localStorage.setItem("lingua:progress", JSON.stringify(p));
    });
    await page.reload();
    const buy = page.locator(".boosts").getByRole("button");
    await expect(buy.nth(1)).toBeDisabled();
    await expect(page.getByText("Still needed: 35 coins")).toBeVisible();
    await buy.nth(0).click();
    await expect(page.getByText("Boost added.")).toBeVisible();
    await expect(page.locator(".stats dd")).toHaveText("10");
    await expect(buy.nth(0)).toBeDisabled();
    await page.reload();
    await expect(page.getByText("20 right answers left")).toBeVisible();

    await page.goto("/en/learn/es/greetings");
    await page.getByRole("button", { name: "Start the exercises" }).click();
    await expect(page.locator(".boost-on")).toContainText("20 right answers left");
    await solve(page, "es", greetings, { firstWrong: true });
    const after = await readProgress(page);
    expect(Object.keys(after.wallet)).toHaveLength(1); // Still the same device after reloading.
    const [used] = Object.values(after.wallet) as { doubleUsed: number }[];
    expect(used!.doubleUsed).toBeGreaterThan(5);
  });

  test("chapter check and word review run to the end", async ({ page }) => {
    await seed(page, { words: ["hello", "goodbye", "thankYou"] });
    await page.goto("/en/practice");
    await expect(page.getByText("3 words due")).toBeVisible();
    await page.getByRole("link", { name: /Review words/ }).click();
    await solve(page, "es", ["hello", "goodbye", "thankYou"]);
    await page.getByRole("link", { name: "Back to practice" }).click();
    await expect(page.getByText("Nothing due right now")).toBeVisible();
    await page.goto("/en/learn/es/check/first-words");
    await expect(page.getByText(/Exercise 1 of/)).toBeVisible();
  });

  test("levels that do not exist yet are not presented as available", async ({ page }) => {
    await page.goto("/en/learn/fr");
    await expect(page.locator(".levels li")).toHaveCount(6);
    await expect(page.locator(".levels li[data-open=true]")).toHaveCount(1);
    await expect(page.locator(".levels").getByText("In development")).toHaveCount(5);
  });
});

test.describe("features that are not connected say so", () => {
  test("AI, speaking, donations and password recovery", async ({ page }) => {
    await seed(page);
    await page.goto("/en/ai");
    await expect(page.getByText("Vorbelo AI isn't connected on this site yet.")).toBeVisible();
    await expect(page.locator("textarea")).toHaveCount(0);
    await page.goto("/en/practice");
    await expect(page.getByText("Speaking practice isn't switched on for this site yet.")).toBeVisible();
    await page.goto("/en/learn/es/greetings");
    await page.getByRole("button", { name: "Ask Vorbelo AI" }).click();
    await expect(page.locator("#helper")).toContainText("isn't connected");
    await page.goto("/en/support");
    await expect(page.getByText("Donations aren't open yet.")).toBeVisible();
    await expect(page.locator('main a[href*="buymeacoffee"], main a[href*="paypal"]')).toHaveCount(0);
    await page.goto("/en/account");
    await page.getByRole("button", { name: "Forgot your password?" }).click();
    await expect(page.getByText("Password recovery isn't available yet")).toBeVisible();
  });
});

test.describe("settings", () => {
  test("theme is kept and applied before the page is drawn", async ({ page }) => {
    await page.goto("/en/settings");
    await page.getByRole("radio", { name: "Dark" }).check();
    await page.reload({ waitUntil: "commit" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("export, wipe, restore and a wrong file", async ({ page }) => {
    await seed(page);
    await page.goto("/en/settings");
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download my data" }).click()]);
    const backup = await file.path();
    await page.getByRole("button", { name: "Delete data on this device" }).click();
    await page.getByRole("button", { name: "Delete everything" }).click();
    expect(await readProgress(page)).toBeNull();
    const input = page.locator("input[type=file]");
    await input.setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"hello":1}') });
    await expect(page.getByText("That file isn't a Vorbelo backup.")).toBeVisible();
    await input.setInputFiles(backup);
    await expect(page.getByText("Your progress was restored.")).toBeVisible();
    expect((await readProgress(page)).lessons["es/greetings"].best).toBe(90);
  });

  test("the character moves, until animations are switched off", async ({ page }) => {
    await seed(page);
    const moving = () => page.locator(".mascot-move").evaluate((e) => getComputedStyle(e).animationName);
    await page.goto("/en");
    expect(await moving()).toBe("breathe");
    await page.goto("/en/settings");
    await page.getByLabel("Animations").uncheck();
    await page.goto("/en");
    expect(await moving()).toBe("none");
  });

  test("a voice is chosen by ear, kept, and moves the character's mouth", async ({ page }) => {
    await seed(page);
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown> & { said: { voice: string; pitch: number }[]; quiet(): void };
      const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService, voiceURI: name, default: false });
      const list = [voice("Microsoft Pablo - Spanish (Spain)", "es-ES"), voice("Microsoft Helena - Spanish (Spain)", "es-ES"), voice("Microsoft David - English", "en-US")];
      speechSynthesis.getVoices = () => list;
      w.said = [];
      w.SpeechSynthesisUtterance = class { constructor(public text: string) {} };
      let last: { onend(): void } | null = null;
      w.quiet = () => last?.onend();
      speechSynthesis.speak = (u) => { w.said.push({ voice: u.voice!.name, pitch: u.pitch }); last = u as never; (u as unknown as { onstart(): void }).onstart(); };
    });
    const last = () => page.evaluate(() => (window as unknown as { said: { voice: string; pitch: number }[] }).said.at(-1));
    await page.goto("/en/voices");
    await page.getByRole("button", { name: "Hear it again" }).click();
    expect(await last()).toEqual({ voice: "Microsoft Helena - Spanish (Spain)", pitch: 1.1 });
    await expect(page.locator(".mascot")).toHaveAttribute("data-talking", "true");
    await page.evaluate(() => (window as unknown as { quiet(): void }).quiet());
    await expect(page.locator(".mascot")).toHaveAttribute("data-talking", "false");
    await page.getByRole("group", { name: "Male voice", exact: true }).getByLabel("Low").check({ force: true });
    expect(await last()).toEqual({ voice: "Microsoft Pablo - Spanish (Spain)", pitch: 0.75 });
    await page.getByLabel(/Microsoft Helena/).check({ force: true });
    expect(await last()).toEqual({ voice: "Microsoft Helena - Spanish (Spain)", pitch: 1 });
    await page.goto("/en/learn/es/greetings");
    await page.getByRole("button", { name: "Listen: Hola" }).click();
    expect(await last()).toEqual({ voice: "Microsoft Helena - Spanish (Spain)", pitch: 1 });
  });

  test("a missing language is explained, and a voice can still be heard", async ({ page }) => {
    await seed(page, { lang: "ja" });
    await page.addInitScript(() => {
      const w = window as unknown as { said: string[]; SpeechSynthesisUtterance: unknown };
      w.said = [];
      const zira = { name: "Microsoft Zira", lang: "en-US", localService: true, voiceURI: "zira", default: true };
      speechSynthesis.getVoices = () => [zira];
      w.SpeechSynthesisUtterance = class { constructor(public text: string) {} };
      speechSynthesis.speak = (u) => { w.said.push(u.text); };
    });
    const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
    await page.goto("/en/voices");
    await expect(page.locator(".notice")).toContainText("no Japanese voice");
    await page.getByRole("group", { name: "Female voice" }).getByLabel("High").check({ force: true });
    expect(await said()).toEqual(["I like coffee."]);
    await page.goto("/en/settings");
    await page.getByLabel("Use audio in lessons").uncheck();
    await page.goto("/en/voices");
    await page.getByLabel("Use audio in lessons").click();
    await page.getByRole("button", { name: "Hear it again" }).click();
    expect(await said()).toEqual(["I like coffee."]);
  });

  test("damaged stored data does not break the app", async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem("lingua:progress", "{oops"); localStorage.setItem("lingua:prefs", '{"theme":7}'); });
    await page.goto("/en/progress");
    await expect(page.getByText("Your progress will appear here")).toBeVisible();
  });
});

test.describe("pages", () => {
  test("legal pages show drafts, missing owner details and licences", async ({ page }) => {
    await page.goto("/en/legal");
    await expect(page.locator(".doc-list a")).toHaveCount(8);
    for (const doc of ["terms", "privacy", "ai", "cookies", "deletion", "copyright", "contact"]) {
      const res = await page.goto(`/en/legal/${doc}`);
      expect(res!.status()).toBe(200);
      await expect(page.getByText(/Draft\. This document/)).toBeVisible();
      expect((await page.locator("main").innerText()).length).toBeGreaterThan(400);
    }
    await expect(page.locator(".todo").first()).toContainText("OWNER ACTION REQUIRED");
    await page.goto("/en/legal/licenses");
    expect(await page.locator("tbody tr").count()).toBeGreaterThan(50);
    await page.goto("/ja/legal/privacy");
    await expect(page.locator("main [lang=en]").first()).toBeVisible();
  });

  test("videos play one at a time, on the Romanian site only", async ({ page }) => {
    await seed(page);
    await page.goto("/ro");
    await page.getByRole("link", { name: "Vezi toate videoclipurile" }).click();
    await expect(page.locator("video")).toHaveCount(12);
    const broken = await page.evaluate(async () => {
      const urls = [...document.querySelectorAll("video")].flatMap((v) => [v.src, v.poster]);
      return (await Promise.all(urls.map(async (u) => ((await fetch(u, { method: "HEAD" })).ok ? "" : u)))).filter(Boolean);
    });
    expect(broken).toEqual([]);
    const play = (n: number) => page.locator("video").nth(n).evaluate((v: HTMLVideoElement) => v.play());
    const paused = (n: number) => page.locator("video").nth(n).evaluate((v: HTMLVideoElement) => v.paused);
    await play(0);
    expect(await paused(0)).toBe(false);
    await play(1);
    await expect.poll(() => paused(0)).toBe(true);
    expect(await paused(1)).toBe(false);
    await page.goto("/en/videos");
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.getByRole("link", { name: "Videoclipuri" })).toHaveCount(0);
  });

  test("unknown addresses give a helpful 404", async ({ page }) => {
    for (const path of ["/en/nope", "/en/learn/xx", "/en/learn/es/nope", "/en/practice/nope", "/en/legal/nope", "/en/learn/en"]) {
      const res = await page.goto(path);
      if (path === "/en/learn/en") continue; // Learning the interface language is handled by the page itself.
      expect(res!.status(), path).toBe(404);
      await expect(page.getByRole("link", { name: "Go to the home page" })).toBeVisible();
    }
  });

  test("a visited lesson opens without a connection", async ({ page, context }) => {
    await page.goto("/en/learn/es/greetings");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await page.reload({ waitUntil: "networkidle" });
    await context.setOffline(true);
    await page.reload();
    await page.getByRole("button", { name: "Start the exercises" }).click();
    await expect(page.getByText(/Exercise 1 of/)).toBeVisible();
    await context.setOffline(false);
  });

  test("phone layout: bottom bar works and nothing overflows", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of ["/de", "/de/learn/ru", "/de/learn/ru/introductions", "/de/settings", "/de/boosts", "/ro", "/ro/videos", "/de/voices", "/ru/voices", "/pl/boosts", "/ro/progress", "/ar/learn/ko/cafe", "/ru/account", "/en/legal/licenses"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
    }
    await page.goto("/en");
    await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Progress" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your progress");
  });

  test("security headers", async ({ request }) => {
    const res = await request.get("/en");
    const h = res.headers();
    expect(h["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'(;|$)/);
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["permissions-policy"]).toContain("camera=()");
    expect(h["x-powered-by"]).toBeUndefined();
  });
});
