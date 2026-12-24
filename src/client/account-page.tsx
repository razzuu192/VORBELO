"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { emptyProgress } from "@/core/progress";
import { Link, useRouter } from "@/i18n/navigation";
import { api, download } from "./api";
import { useApp } from "./app-context";
import { progressStore, setPrefs } from "./store";
import { Dialog, useErrorText } from "./ui";

export function AccountPage() {
  const t = useTranslations("account");
  const { user } = useApp();
  const [token, setToken] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const read = () => {
      const match = /^#reset=([\w-]+)$/.exec(location.hash);
      if (!match) return;
      setToken(match[1]!);
      // Take the one-time token out of the address bar and history.
      history.replaceState(null, "", location.pathname);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  return (
    <div className="account">
      <h1>{t("title")}</h1>
      <p role="status" className="success">{message}</p>
      {token ? <Reset token={token} onDone={() => { setToken(null); setMessage(t("resetDone")); }} />
        : user ? <SignedIn onMessage={setMessage} /> : <SignedOut onMessage={setMessage} />}
    </div>
  );
}

/** A form that shows what went wrong next to its button and cannot be sent twice. */
function Form({ submit, label, children }: { submit(data: FormData): Promise<void>; label: string; children: ReactNode }) {
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    try {
      await submit(new FormData(form));
      form.reset();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="form" onSubmit={(e) => void send(e)}>
      {children}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="btn primary" disabled={busy}>{label}</button>
    </form>
  );
}

function Email({ name = "email", label }: { name?: string; label?: string }) {
  const t = useTranslations("account");
  return <label className="field"><span>{label ?? t("email")}</span><input name={name} type="email" autoComplete="email" required maxLength={254} dir="ltr" /></label>;
}

function Password({ name = "password", label, fresh }: { name?: string; label?: string; fresh?: boolean }) {
  const t = useTranslations("account");
  return (
    <label className="field">
      <span>{label ?? t("password")}</span>
      {fresh && <span className="hint">{t("passwordHint")}</span>}
      <input name={name} type="password" autoComplete={fresh ? "new-password" : "current-password"} required minLength={fresh ? 12 : undefined} maxLength={200} dir="ltr" />
    </label>
  );
}

const field = (data: FormData, name: string) => String(data.get(name) ?? "");

export function SignedOut({ onMessage }: { onMessage(m: string): void }) {
  const t = useTranslations("account");
  const router = useRouter();
  const locale = useLocale();
  const { caps, requireAdult } = useApp();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const show = (m: typeof mode) => { setMode(m); onMessage(""); };

  if (mode === "forgot") {
    return (
      <>
        <h2>{t("forgot")}</h2>
        {caps.email ? (
          <Form label={t("sendLink")} submit={async (d) => {
            await api("/api/account/reset", { method: "POST", body: { email: field(d, "email"), locale } });
            onMessage(t("linkSent"));
          }}><Email /></Form>
        ) : <p className="notice">{t("noEmail")}</p>}
        <button className="btn quiet" onClick={() => show("in")}>{t("signIn")}</button>
      </>
    );
  }
  const up = mode === "up";
  return (
    <>
      <p>{t("optional")}</p>
      <div className="segmented" role="radiogroup" aria-label={t("title")}>
        <label><input type="radio" name="mode" checked={!up} onChange={() => show("in")} /><span>{t("signIn")}</span></label>
        <label><input type="radio" name="mode" checked={up} onChange={() => show("up")} /><span>{t("signUp")}</span></label>
      </div>
      <Form key={mode} label={up ? t("signUp") : t("signIn")} submit={async (d) => {
        const body = { email: field(d, "email"), password: field(d, "password") };
        if (up && !(await requireAdult())) return;
        await api(up ? "/api/account" : "/api/account/session", { method: "POST", body });
        onMessage("");
        router.refresh();
      }}>
        <Email />
        <Password fresh={up} />
        {up && !caps.email && <p className="notice">{t("noEmail")}</p>}
        {up && (
          <p className="hint">
            {t.rich("agreeRich", {
              terms: (c) => <Link href="/legal/terms">{c}</Link>,
              privacy: (c) => <Link href="/legal/privacy">{c}</Link>,
            })}
          </p>
        )}
      </Form>
      {!up && <button className="btn quiet" onClick={() => show("forgot")}>{t("forgot")}</button>}
    </>
  );
}

function SignedIn({ onMessage }: { onMessage(m: string): void }) {
  const t = useTranslations("account");
  const router = useRouter();
  const errorText = useErrorText();
  const { user, sync, syncNow } = useApp();
  const [deleting, setDeleting] = useState(false);

  const run = async (work: () => Promise<void>) => {
    try { await work(); } catch (e) { onMessage(errorText(e)); }
  };
  const signOut = () => run(async () => {
    const saved = await syncNow();
    await api("/api/account/session", { method: "DELETE" });
    // Once it is safely in the account, take it off this device for whoever uses it next.
    if (saved) { progressStore.set(emptyProgress); setPrefs({ owner: null }); }
    router.refresh();
  });

  return (
    <>
      <p>{t("signedInAs", { email: user!.email })}</p>
      <p role="status" className="hint">{sync === "synced" ? t("synced") : sync === "failed" ? t("syncFailed") : ""}</p>
      <p className="hint">{t("signOutNote")}</p>
      <div className="row">
        <button className="btn" onClick={() => void signOut()}>{t("signOut")}</button>
        <button className="btn" onClick={() => void run(async () => { await api("/api/account/session?others=1", { method: "DELETE" }); onMessage(t("sessionsDone")); })}>{t("sessions")}</button>
        <button className="btn" onClick={() => void run(async () => download("vorbelo-account.json", await (await api("/api/account/export")).text()))}>{t("exportAll")}</button>
      </div>

      <details className="fold"><summary>{t("changeEmail")}</summary>
        <Form label={t("changeEmail")} submit={async (d) => { await api("/api/account", { method: "PATCH", body: { password: field(d, "password"), newEmail: field(d, "newEmail") } }); router.refresh(); }}>
          <Email name="newEmail" /><Password label={t("current")} />
        </Form>
      </details>
      <details className="fold"><summary>{t("changePassword")}</summary>
        <Form label={t("changePassword")} submit={async (d) => { await api("/api/account", { method: "PATCH", body: { password: field(d, "password"), newPassword: field(d, "newPassword") } }); onMessage(t("sessionsDone")); }}>
          <Password label={t("current")} /><Password name="newPassword" label={t("newPassword")} fresh />
        </Form>
      </details>

      <section className="danger-zone" aria-labelledby="delete">
        <h2 id="delete">{t("delete")}</h2>
        <p>{t("deleteHint")}</p>
        <button className="btn danger" onClick={() => setDeleting(true)}>{t("delete")}</button>
      </section>
      {deleting && (
        <Dialog title={t("delete")} onClose={() => setDeleting(false)}>
          <p>{t("deleteHint")}</p><p>{t("keepLocal")}</p>
          <Form label={t("deleteYes")} submit={async (d) => {
            await api("/api/account", { method: "DELETE", body: { password: field(d, "password") } });
            setPrefs({ owner: null });
            setDeleting(false);
            onMessage(t("deleted"));
            router.refresh();
          }}><Password label={t("current")} /></Form>
        </Dialog>
      )}
    </>
  );
}

function Reset({ token, onDone }: { token: string; onDone(): void }) {
  const t = useTranslations("account");
  const router = useRouter();
  return (
    <>
      <h2>{t("resetTitle")}</h2>
      <Form label={t("changePassword")} submit={async (d) => {
        await api("/api/account/reset", { method: "PUT", body: { token, password: field(d, "password") } });
        onDone();
        router.refresh();
      }}><Password label={t("newPassword")} fresh /></Form>
    </>
  );
}
