import AxeBuilder from "@axe-core/playwright";
import { expect, newEmail, seed, test } from "./helpers";

test.beforeEach(async ({ context }) => { await context.clearCookies({ name: "lingua_welcome" }); });

const skip = "Skip, continue without an account";

test("the first screen offers sign in, sign up and skip, and skip is remembered", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await page.getByRole("button", { name: skip }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page.getByRole("button", { name: skip })).toHaveCount(0);
});

test("signing up and signing in from the first screen both lead into the app", async ({ page }) => {
  const email = newEmail();
  await page.goto("/en");
  await page.getByRole("radio", { name: "Create account" }).check();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("correct horse battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "16 or older" }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/en");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("wrong wrong wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("The email address or password is incorrect.")).toBeVisible();
  await page.getByLabel("Password").fill("correct horse battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
});

test("other addresses open directly, and deleting device data brings the screen back", async ({ page }) => {
  await seed(page);
  await page.goto("/en/legal/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy Policy");
  await page.goto("/en");
  await page.getByRole("button", { name: skip }).click();
  await page.goto("/en/settings");
  await page.getByRole("button", { name: "Delete data on this device" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.goto("/en");
  await expect(page.getByRole("button", { name: skip })).toBeVisible();
});

for (const [locale, colorScheme, width] of [["en", "light", 1280], ["ro", "dark", 1280], ["ar", "light", 320], ["de", "dark", 320]] as const) {
  test(`first screen in ${locale}, ${colorScheme}, ${width}px: accessible, no overflow`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/${locale}`, { waitUntil: "networkidle" });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}
