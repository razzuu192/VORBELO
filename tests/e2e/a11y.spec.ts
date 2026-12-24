import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, seed, test } from "./helpers";

const scan = async (page: Page) => {
  // Colours are only final once a fade-in has ended.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
};

const PATHS = ["", "/learn/ja", "/learn/ja/greetings", "/ai", "/practice", "/progress", "/boosts", "/voices", "/settings", "/account", "/support", "/legal", "/legal/privacy", "/legal/licenses", "/nope"];

for (const [locale, colorScheme] of [["en", "light"], ["ro", "dark"], ["ar", "light"]] as const) {
  test.describe(`${locale}, ${colorScheme}`, () => {
    test.use({ colorScheme });
    for (const path of PATHS) {
      test(`${path || "/"} has no detectable accessibility problems`, async ({ page }) => {
        await seed(page, { lang: "ja", words: ["hello", "goodbye"] });
        await page.goto(`/${locale}${path}`, { waitUntil: "networkidle" });
        expect(await scan(page)).toEqual([]);
      });
    }
  });
}

test("the Romanian videos page has no detectable problems", async ({ page }) => {
  await page.goto("/ro/videos", { waitUntil: "networkidle" });
  await page.locator("summary").first().click();
  expect(await scan(page)).toEqual([]);
});

test("exercises and dialogs have no detectable problems", async ({ page }) => {
  await page.goto("/en/learn/es/greetings");
  await page.getByRole("button", { name: "Start the exercises" }).click();
  const seen = new Set<string>();
  for (let i = 0; i < 25; i++) {
    const title = await page.locator(".step h2").innerText();
    if (!seen.has(title)) expect(await scan(page), title).toEqual([]);
    await page.getByRole("button", { name: "Skip" }).click();
    if (!seen.has(title)) expect(await scan(page), `${title}, answered`).toEqual([]);
    seen.add(title);
    await page.getByRole("button", { name: "Continue" }).click();
    if (seen.size === 4 || await page.locator(".finished").isVisible()) break;
  }
  expect(seen.size).toBeGreaterThanOrEqual(3);
  await page.goto("/en/settings");
  await page.getByRole("button", { name: /Interface language/ }).click();
  expect(await scan(page)).toEqual([]);
});

test("a lesson can be done with the keyboard alone", async ({ page }) => {
  await page.goto("/en/learn/es/greetings");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Start the exercises" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".step h2")).toBeFocused();
  await page.getByRole("button", { name: "Skip" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Exercise 2 of/)).toBeVisible();
  await expect(page.locator(".step h2")).toBeFocused();
});

test("a dialog closes with Escape and gives focus back", async ({ page }) => {
  await page.goto("/en");
  const opener = page.getByRole("button", { name: /Interface language/ });
  await opener.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("reduced motion is respected", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/learn/es/greetings");
  await page.getByRole("button", { name: "Start the exercises" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  const moving = (what: string) => page.locator(what).evaluate((e) => getComputedStyle(e).animationName);
  expect(await moving(".verdict")).toBe("none");
  // The character only moves on the spot, unless animations are asked for.
  expect(await moving(".mascot-move")).toBe("breathe");
  await page.goto("/en/settings");
  await expect(page.getByLabel("Animations")).not.toBeChecked();
  await page.getByLabel("Animations").check();
  await page.reload();
  await expect(page.getByLabel("Animations")).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBe("on");
});
