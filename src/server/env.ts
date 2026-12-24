import "server-only";

const read = (name: string) => process.env[name]?.trim() || undefined;
const num = (name: string, fallback: number) => {
  const raw = read(name);
  const n = Number(raw);
  return raw !== undefined && Number.isFinite(n) && n >= 0 ? n : fallback;
};

function donation(service: string, raw: string | undefined, allowed: (host: string, path: string) => boolean) {
  if (!raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  const site = url.hostname.replace(/^www\./, "");
  return url.protocol === "https:" && allowed(site, url.pathname) ? { service, site, href: url.href } : null;
}

export const isProduction = process.env.NODE_ENV === "production";

/** Server configuration, read when used so a build needs no secrets. */
export const env = {
  get appUrl() {
    const url = new URL(read("APP_URL") ?? "http://localhost:3000");
    if (isProduction && url.protocol !== "https:" && url.hostname !== "localhost") {
      throw new Error("APP_URL must use https in production");
    }
    return url;
  },
  get databaseUrl() { return read("DATABASE_URL"); },
  get pgliteDir() { return read("PGLITE_DIR") ?? "./.data"; },
  /** Lets a production build run on the embedded database, for local testing only. */
  get allowEmbeddedDb() { return !isProduction || read("ALLOW_EMBEDDED_DB") === "true"; },
  get rateLimitSecret() {
    const secret = read("RATE_LIMIT_SECRET");
    if (secret && secret.length >= 32) return secret;
    if (isProduction) throw new Error("RATE_LIMIT_SECRET (32+ characters) is required in production");
    return "development-only-secret-not-for-production";
  },
  get trustedProxyHops() { return Math.max(1, num("TRUSTED_PROXY_HOPS", 1)); },
  get cronSecret() { return read("CRON_SECRET"); },

  get aiProvider() { return read("AI_PROVIDER"); },
  get anthropicKey() { return read("ANTHROPIC_API_KEY"); },
  get geminiKey() { return read("GEMINI_API_KEY"); },
  get aiModel() { return read("AI_MODEL") ?? (read("AI_PROVIDER") === "gemini" ? "gemini-3.5-flash-lite" : "claude-opus-5-6"); },
  get aiEffort() { return read("AI_EFFORT") ?? "low"; },
  get aiBudgetUsd() { return num("AI_MONTHLY_BUDGET_USD", 50); },
  get aiPriceInput() { return num("AI_PRICE_INPUT", read("AI_PROVIDER") === "gemini" ? 1.5 : 4); },
  get aiPriceOutput() { return num("AI_PRICE_OUTPUT", read("AI_PROVIDER") === "gemini" ? 7.5 : 20); },
  get aiPerDay() { return num("AI_MESSAGES_PER_DAY", 60); },

  get voiceProvider() { return read("VOICE_PROVIDER"); },
  get azureKey() { return read("AZURE_SPEECH_KEY"); },
  get azureRegion() { return read("AZURE_SPEECH_REGION") ?? "westeurope"; },
  get voicePerDay() { return num("VOICE_REQUESTS_PER_DAY", 300); },
  get allowBrowserRecognition() { return read("ALLOW_BROWSER_RECOGNITION") === "true"; },

  get emailProvider() { return read("EMAIL_PROVIDER"); },
  get resendKey() { return read("RESEND_API_KEY"); },
  get emailFrom() { return read("EMAIL_FROM"); },

  /** Only these two services are linked, so a typing mistake cannot send people elsewhere. */
  get donations() {
    return [
      donation("Buy Me a Coffee", read("DONATION_URL"), (host, path) => host === "buymeacoffee.com" && path.length > 1),
      donation("PayPal", read("PAYPAL_URL"), (host, path) =>
        (host === "paypal.me" && path.length > 1) || (host === "paypal.com" && /^\/(paypalme\/.+|donate\/?)$/.test(path))),
    ].filter((d) => d !== null);
  },
  get legal() {
    return {
      name: read("LEGAL_OPERATOR_NAME"),
      address: read("LEGAL_OPERATOR_ADDRESS"),
      registration: read("LEGAL_REGISTRATION"),
      contact: read("LEGAL_CONTACT_EMAIL"),
      privacy: read("LEGAL_PRIVACY_EMAIL"),
      hosting: read("LEGAL_HOSTING_PROVIDER"),
      backups: read("LEGAL_BACKUP_RETENTION"),
      donations: this.donations.map((d) => d.service).join(", ") || "Buy Me a Coffee, PayPal",
      /** The legal texts must name the company that really receives AI messages. */
      ai: !isProduction && read("AI_PROVIDER") === "gemini" ? "Google (Gemini)" : "Anthropic (Claude)",
      /** Removes the "draft" banner. Set only after a lawyer has approved the texts. */
      approved: read("LEGAL_DOCS_APPROVED") === "true",
    };
  },
};
