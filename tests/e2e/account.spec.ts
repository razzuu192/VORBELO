import { expect, newEmail, readProgress, register, seed, test } from "./helpers";

const PASSWORD = "correct horse battery";

test("register, sync to a second device, sign out and delete", async ({ page, browser, baseURL }) => {
  const email = newEmail();
  await seed(page);
  await register(page, email);
  await expect(page.getByText("Progress synced")).toBeVisible();

  const second = await browser.newContext({ baseURL, locale: "en-US", extraHTTPHeaders: { "x-forwarded-for": "10.9.9.9" } });
  const other = await second.newPage();
  await other.goto("/en/account");
  await other.getByLabel("Email address").fill(email);
  await other.getByLabel("Password").fill("not the password");
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other.getByRole("alert").filter({ hasText: "incorrect" })).toBeVisible();
  await other.getByLabel("Password").fill(PASSWORD);
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other.getByText("Progress synced")).toBeVisible();
  expect((await readProgress(other)).lessons["es/greetings"].best).toBe(90);

  // Export holds the account but no password hash or tokens.
  const [file] = await Promise.all([other.waitForEvent("download"), other.getByRole("button", { name: "Download all account data" }).click()]);
  const text = await (await file.createReadStream()).toArray().then((c) => Buffer.concat(c).toString());
  expect(JSON.parse(text).account.email).toBe(email);
  expect(text).not.toMatch(/hash|token|scrypt/i);

  // Changing the password signs out the first device.
  await other.locator("summary", { hasText: "Change password" }).click();
  const form = other.locator("details[open] form");
  await form.getByLabel("Current password").fill(PASSWORD);
  await form.getByLabel("New password").fill("another long phrase here");
  await form.getByRole("button", { name: "Change password" }).click();
  await expect(other.getByText("Other devices were signed out.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Forgot your password?" })).toBeVisible();

  // Signing out clears this device but not the account.
  await other.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(other.getByRole("button", { name: "Forgot your password?" })).toBeVisible();
  expect(Object.keys((await readProgress(other)).lessons)).toHaveLength(0);

  await other.getByLabel("Email address").fill(email);
  await other.getByLabel("Password").fill("another long phrase here");
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other.getByText("Progress synced")).toBeVisible();
  await other.getByRole("button", { name: "Delete account" }).click();
  const dialog = other.getByRole("dialog");
  await dialog.getByLabel("Current password").fill("wrong wrong wrong");
  await dialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByLabel("Current password").fill("another long phrase here");
  await dialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(other.getByText("Your account was deleted.")).toBeVisible();
  await other.getByLabel("Email address").fill(email);
  await other.getByLabel("Password").fill("another long phrase here");
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other.getByRole("alert").filter({ hasText: "incorrect" })).toBeVisible();
  await second.close();
});

test("deleting device data while signed in also signs out and does not come back", async ({ page }) => {
  await seed(page);
  await register(page, newEmail());
  await expect(page.getByText("Progress synced")).toBeVisible();
  await page.goto("/en/settings");
  await page.getByRole("button", { name: "Delete data on this device" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.waitForTimeout(2500); // Longer than the sync delay.
  expect((await readProgress(page))?.lessons ?? {}).toEqual({});
});

test("two accounts on one device never mix", async ({ page }) => {
  await seed(page);
  await register(page, newEmail());
  await expect(page.getByText("Progress synced")).toBeVisible();
  // The session ends without a proper sign-out, for example by clearing cookies.
  await page.context().clearCookies();
  await page.goto("/en/account");
  await page.getByRole("radio", { name: "Create account" }).check();
  await page.getByLabel("Email address").fill(newEmail());
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Progress synced")).toBeVisible();
  expect((await readProgress(page)).lessons).toEqual({});
});

test("under-16s cannot open an account", async ({ page }) => {
  await page.goto("/en/account");
  await page.getByRole("radio", { name: "Create account" }).check();
  await page.getByLabel("Email address").fill(newEmail());
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "Under 16" }).click();
  await expect(page.getByText("switched off for under-16s")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Signed in as")).toHaveCount(0);
});

test("weak passwords and taken addresses are refused", async ({ page, request, baseURL }) => {
  const headers = { origin: baseURL!, "x-lingua-age": "16plus" };
  const post = (data: unknown) => request.post("/api/account", { headers, data });
  const email = newEmail();
  expect(await (await post({ email: "nope", password: PASSWORD })).json()).toEqual({ error: "bad_email" });
  expect(await (await post({ email, password: "short" })).json()).toEqual({ error: "bad_password" });
  expect(await (await post({ email, password: "password1234" })).json()).toEqual({ error: "common_password" });
  await register(page, email);
  const taken = await post({ email: email.toUpperCase(), password: PASSWORD });
  expect(taken.status()).toBe(409);
});

test("the API refuses other sites, strangers, bad input and floods", async ({ request, baseURL }) => {
  const origin = baseURL!;
  const age = { "x-lingua-age": "16plus" };
  const body = { email: newEmail(), password: PASSWORD };
  expect((await request.post("/api/account", { headers: { ...age }, data: body })).status(), "no origin").toBe(403);
  expect((await request.post("/api/account", { headers: { ...age, origin: "https://evil.example" }, data: body })).status(), "other site").toBe(403);
  expect((await request.post("/api/account", { headers: { origin }, data: body })).status(), "no age").toBe(403);
  expect((await request.put("/api/progress", { headers: { origin }, data: {} })).status(), "stranger").toBe(401);
  expect((await request.get("/api/account/export")).status()).toBe(401);
  expect((await request.post("/api/account/session", { headers: { origin, "content-type": "application/json" }, data: "{bad" })).status()).toBe(400);
  expect((await request.post("/api/account/session", { headers: { origin }, data: { email: "a".repeat(100_000), password: "x" } })).status()).toBe(413);
  expect((await request.post("/api/ai/chat", { headers: { origin, ...age }, data: {} })).status()).toBe(503);
  expect((await request.get("/api/voice/tts?lang=es&c=hello")).status()).toBe(503);
  expect((await request.get("/api/cron/purge")).status()).toBe(401);
  expect((await request.get("/api/cron/purge", { headers: { authorization: "Bearer e2e-cron" } })).status()).toBe(200);

  const flood = newEmail();
  const answers: number[] = [];
  for (let i = 0; i < 11; i++) answers.push((await request.post("/api/account/session", { headers: { origin }, data: { email: flood, password: "guess guess guess" } })).status());
  expect(answers.slice(0, 10)).toEqual(Array(10).fill(401));
  expect(answers[10]).toBe(429);
});

test("losing the connection keeps progress and says so", async ({ page, context }) => {
  await seed(page);
  await register(page, newEmail());
  await expect(page.getByText("Progress synced")).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Sign out on all other devices" }).click();
  await expect(page.getByText("You're offline.")).toBeVisible();
  expect((await readProgress(page)).lessons["es/greetings"].best).toBe(90);
  await context.setOffline(false);
});
