import AxeBuilder from "@axe-core/playwright";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, micCalls, newEmail, register, seed, test } from "./helpers";

/** What the test server tried to send to outside companies. */
const sent = () => {
  const file = path.join(process.env.LINGUA_E2E_DIR!, "outside.ndjson");
  return existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
};

test("AI asks for age first, streams a reply as plain text, and sends no identity", async ({ page }) => {
  await seed(page);
  await page.goto("/en/ai");
  await expect(page.getByText("You're talking to an AI, not a person.")).toBeVisible();
  // The company is named in the terms, one click away.
  await expect(page.locator(".chat .notice")).not.toContainText("Anthropic");
  await expect(page.locator(".chat .notice").getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/en/legal/terms");
  await page.getByRole("textbox").fill("TEST-ONE How do I say hello?");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "16 or older" }).click();
  // Markup from the model is shown, never run.
  await expect(page.locator(".turn.assistant")).toContainText("Test reply: <b>¡hola!</b>");
  const call = sent().find((e) => e.to === "anthropic" && JSON.stringify(e.body.messages).includes("TEST-ONE"));
  expect(call.body.model).toBe("claude-opus-5-6");
  expect(JSON.stringify(call.body)).not.toMatch(/testdevice|10\.\d+\.\d+\.\d+|@lingua\.test/);

  await page.getByRole("button", { name: "Report", exact: true }).click();
  await page.getByRole("button", { name: "It's inaccurate" }).click();
  await expect(page.getByText(/The report was saved. Reference: [0-9a-f]{8}/)).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Clear conversation" }).click();
  await expect(page.locator(".turn")).toHaveCount(0);
});

test("AI says a phrase aloud when asked, and hides its marks", async ({ page }) => {
  await seed(page, { age: "adult" });
  const spoken: string[] = [];
  page.on("request", (r) => { if (r.url().endsWith("/api/voice/tts") && r.method() === "POST") { const b = r.postDataJSON() as { lang: string; text: string }; spoken.push(`${b.lang}:${b.text}`); } });
  await page.goto("/en/ai");
  await page.getByRole("textbox").fill("TEST-SAY how is it pronounced?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".turn.assistant p").first()).toHaveText("Say Hola to a friend.");
  await expect.poll(() => spoken).toEqual(["en:Say", "es:Hola", "en:to a friend."]);
  await page.getByRole("button", { name: "Listen: Hola" }).click();
  await expect.poll(() => spoken.at(-1)).toBe("es:Hola");
  await page.goto("/en/legal/terms");
  await expect(page.getByText("runs on a language model from Anthropic (Claude)")).toBeVisible();
});

test("AI refusals, failures and stopping are handled", async ({ page }) => {
  await seed(page, { age: "adult" });
  await page.goto("/en/ai");
  const box = page.getByRole("textbox");
  await box.fill("TEST-REFUSE");
  await page.keyboard.press("Enter");
  await expect(page.getByText("I can't help with that. Let's get back to Spanish.")).toBeVisible();

  await box.fill("TEST-FAIL please");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "Something went wrong" })).toBeVisible();
  await expect(box).toHaveValue("TEST-FAIL please"); // Nothing typed is lost.
  await expect(page.getByText("secret detail")).toHaveCount(0);

  await box.fill("TEST-SLOW");
  await page.keyboard.press("Enter");
  await expect(page.locator(".turn.assistant").last()).toContainText("word3");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  const text = await page.locator(".turn.assistant p").last().innerText();
  await page.waitForTimeout(500);
  expect(await page.locator(".turn.assistant p").last().innerText()).toBe(text);
});

test("under-16s get neither AI nor microphone", async ({ page, request, baseURL }) => {
  await seed(page);
  await page.goto("/en/ai");
  await page.getByRole("textbox").fill("hi");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Under 16" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Continue" }).click();
  await expect(page.locator(".turn")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Start recording" })).toHaveCount(0);
  expect(await micCalls(page)).toBe(0);
  const turns = [{ role: "user", content: "hi" }];
  const res = await request.post("/api/ai/chat", { headers: { origin: baseURL! }, data: { ui: "en", target: "es", turns } });
  expect(await res.json()).toEqual({ error: "age_required" });
});

test("AI limits repeated use", async ({ request, baseURL }) => {
  const headers = { origin: baseURL!, "x-lingua-age": "16plus" };
  const data = { ui: "en", target: "es", turns: [{ role: "user", content: "hi" }] };
  const codes: number[] = [];
  // The count restarts each clock minute, so allow for one restart in the middle.
  for (let i = 0; i < 24 && !codes.includes(429); i++) codes.push((await request.post("/api/ai/chat", { headers, data })).status());
  expect(codes[0]).toBe(200);
  expect(codes).toContain(429);
  const bad = await request.post("/api/ai/chat", { headers: { ...headers, "x-forwarded-for": "10.1.1.1" }, data: { ...data, turns: [{ role: "system", content: "x" }] } });
  expect(bad.status()).toBe(400);
});

test("a wrong answer can be explained by AI without leaving the lesson", async ({ page }) => {
  await seed(page, { age: "adult" });
  await page.goto("/en/learn/es/greetings");
  await page.getByRole("button", { name: "Start the exercises" }).click();
  for (let i = 0; i < 25; i++) {
    if ((await page.locator(".step h2").innerText()) === "What does this mean?") {
      const shown = (await page.locator(".prompt > span").first().innerText()).trim();
      const wrong = page.locator(".option", { hasNotText: shown === "Hola" ? "Hello" : shown === "Adiós" ? "Goodbye" : "§" });
      // Try the first option; if it happened to be right, go on to the next question.
      await wrong.first().click();
      await page.getByRole("button", { name: "Check" }).click();
      const why = page.getByRole("button", { name: "Why?" });
      if (await why.isVisible()) {
        await why.click();
        await expect(page.locator("#helper .turn.user")).toContainText("Why?");
        await expect(page.locator("#helper .turn.assistant")).toContainText("Test reply");
        await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
        return;
      }
    } else await page.getByRole("button", { name: "Skip" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
  }
  throw new Error("Never got a wrong answer");
});

test("speaking: consent, visible recording, a score with its limits, and the microphone released", async ({ page }) => {
  await seed(page, { age: "adult" });
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => {
      const s = await open(c);
      (window as unknown as { track: MediaStreamTrack }).track = s.getAudioTracks()[0]!;
      return s;
    };
  });
  await page.goto("/en/practice/speaking");
  await expect(page.getByRole("heading", { name: "Say this aloud" })).toBeVisible();
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.getByText("your voice is sent to Microsoft Azure Speech")).toBeVisible();
  expect(await micCalls(page)).toBe(0);
  await page.getByRole("button", { name: "Allow and continue" }).click();
  await expect(page.locator(".mic-status")).toHaveText("Recording");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByText("Heard: Hola.")).toBeVisible();
  await expect(page.getByText("This is an automatic estimate.")).toBeVisible();
  await expect(page.getByText("hola: 91 out of 100")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { track: MediaStreamTrack }).track.readyState)).toBe("ended");
  const call = sent().find((e) => e.to === "azure-listen");
  expect(call.bytes).toBeGreaterThan(5000);
});

test("speaking: a blocked microphone and declining consent both lead to text", async ({ page }) => {
  await seed(page, { age: "adult" });
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError")); });
  await page.goto("/en/practice/speaking");
  await page.getByRole("button", { name: "Start recording" }).click();
  await page.getByRole("button", { name: "Keep using text" }).click();
  await expect(page.locator(".mic-status")).toHaveText("");
  await page.getByRole("button", { name: "Start recording" }).click();
  await page.getByRole("button", { name: "Allow and continue" }).click();
  await expect(page.getByText("The microphone is blocked.")).toBeVisible();
  await page.getByRole("button", { name: "Skip" }).click();
});

test("audio can be played, and voice can be switched off entirely", async ({ page }) => {
  await seed(page);
  await page.goto("/en/learn/es/greetings");
  const [res] = await Promise.all([page.waitForResponse(/api\/voice\/tts/), page.getByRole("button", { name: "Listen: Hola" }).click()]);
  expect(res.status()).toBeLessThan(300);
  await page.goto("/en/settings");
  await page.getByLabel("Use audio in lessons").uncheck();
  await page.getByLabel("Use the microphone").uncheck();
  await page.goto("/en/learn/es/greetings");
  await expect(page.getByRole("button", { name: "Start the exercises" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Listen/ })).toHaveCount(0);
  await page.goto("/en/ai");
  await expect(page.getByRole("button", { name: "Start recording" })).toHaveCount(0);
});

test("password reset by e-mail works once and reveals nothing about accounts", async ({ page }) => {
  const email = newEmail();
  await register(page, email);
  await page.context().clearCookies();
  const ask = async (address: string) => {
    await page.goto("/en/account");
    await page.getByRole("button", { name: "Forgot your password?" }).click();
    await page.getByLabel("Email address").fill(address);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("If there's an account for that address")).toBeVisible();
  };
  const stranger = newEmail();
  await ask(stranger);
  await ask(email);
  const mail = () => sent().find((e) => e.to === "resend" && e.body.to === email);
  await expect.poll(mail).toBeTruthy();
  expect(sent().some((e) => e.to === "resend" && e.body.to === stranger)).toBe(false);
  const link = /https?:\S+/.exec(mail().body.text)![0];

  await page.goto("about:blank");
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  expect(page.url()).not.toContain("reset=");
  await page.getByLabel("New password").fill("a completely new phrase");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Your password was changed.")).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("a completely new phrase");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

  await page.goto("about:blank");
  await page.goto(link);
  await page.getByLabel("New password").fill("yet another new phrase");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("This link has expired or was already used.")).toBeVisible();
});

test("the donation links open the configured profiles and unlock nothing", async ({ page }) => {
  await page.goto("/en/support");
  for (const [service, href] of [["Buy Me a Coffee", "https://buymeacoffee.com/example-profile"], ["PayPal", "https://paypal.me/example-profile"]] as const) {
    const link = page.getByRole("link", { name: `Donate on ${service}` });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("rel", /noopener/);
  }
  await expect(page.getByText("You will never need to donate to access any feature.")).toBeVisible();
});
