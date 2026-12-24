import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig } from "@playwright/test";

/**
 * Runs against the production build ("npm run build" first) on two servers:
 *  - plain: nothing configured, the way a fresh installation starts;
 *  - connected: AI, voice, e-mail and donations configured, with every outside
 *    company replaced by tests/e2e/fake-services.mjs. No real service is called.
 */
// Workers load this file too, so the folder is handed down through the environment.
const dir = (process.env.LINGUA_E2E_DIR ??= mkdtempSync(path.join(tmpdir(), "lingua-e2e-")));
const start = (port: number) => `node node_modules/next/dist/bin/next start -p ${port}`;
const common = {
  // Empty values win over .env.local, so tests never use the owner's real keys or database.
  DATABASE_URL: "", AI_PROVIDER: "", ANTHROPIC_API_KEY: "", GEMINI_API_KEY: "", AI_MONTHLY_BUDGET_USD: "50", VOICE_PROVIDER: "", AZURE_SPEECH_KEY: "",
  EMAIL_PROVIDER: "", RESEND_API_KEY: "", EMAIL_FROM: "", DONATION_URL: "", PAYPAL_URL: "",
  ALLOW_EMBEDDED_DB: "true", RATE_LIMIT_SECRET: "end-to-end-tests-only-0123456789abcdef", CRON_SECRET: "e2e-cron",
};

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/warm-up.ts",
  fullyParallel: true,
  workers: 6,
  retries: 0,
  timeout: 45_000,
  reporter: [["list"]],
  use: {
    channel: "chrome",
    locale: "en-US",
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] },
  },
  projects: [
    { name: "plain", testMatch: /(plain|a11y|account|welcome)\.spec\.ts/, use: { baseURL: "http://localhost:3200" } },
    { name: "connected", testMatch: /connected\.spec\.ts/, use: { baseURL: "http://localhost:3201" } },
  ],
  webServer: [
    {
      command: start(3200),
      url: "http://localhost:3200/en",
      env: { ...common, APP_URL: "http://localhost:3200", PGLITE_DIR: path.join(dir, "plain") },
    },
    {
      command: start(3201),
      url: "http://localhost:3201/en",
      env: {
        ...common,
        APP_URL: "http://localhost:3201",
        PGLITE_DIR: path.join(dir, "connected"),
        NODE_OPTIONS: `--import ${pathToFileURL(path.resolve("tests/e2e/fake-services.mjs")).href}`,
        FAKE_LOG: path.join(dir, "outside.ndjson"),
        AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "test-key",
        VOICE_PROVIDER: "azure", AZURE_SPEECH_KEY: "test-key",
        EMAIL_PROVIDER: "resend", RESEND_API_KEY: "test-key", EMAIL_FROM: "Lingua <test@lingua.test>",
        DONATION_URL: "https://buymeacoffee.com/example-profile", PAYPAL_URL: "https://paypal.me/example-profile",
      },
    },
  ],
});
