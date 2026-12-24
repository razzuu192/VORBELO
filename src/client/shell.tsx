"use client";

import { AudioLines, BookOpen, ChartNoAxesColumn, Dumbbell, HeartHandshake, MessagesSquare, Settings, SquarePlay, Zap } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useApp } from "./app-context";

const NAV = [
  { href: "/learn", key: "learn", Icon: BookOpen },
  { href: "/ai", key: "ai", Icon: MessagesSquare },
  { href: "/practice", key: "practice", Icon: Dumbbell },
  { href: "/progress", key: "progress", Icon: ChartNoAxesColumn },
  { href: "/settings", key: "settings", Icon: Settings },
] as const;

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden>
      <path fill="var(--mark, var(--primary))" d="M18 4h28a14 14 0 0 1 14 14v18a14 14 0 0 1-14 14H29L16.5 60.5A1.5 1.5 0 0 1 14 59.4V49.4A14 14 0 0 1 4 36V18A14 14 0 0 1 18 4z" />
      <path d="M19 16.5 30.5 38 38.5 23" fill="none" stroke="var(--mark-ink, var(--on-primary))" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="44.5" cy="14.5" r="4.6" fill="var(--sun)" />
    </svg>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const t = useTranslations("nav");
  const rewards = useTranslations("rewards");
  const voices = useTranslations("voices");
  const locale = useLocale();
  const path = usePathname();
  const { user, welcomed } = useApp();
  // The sign-in screen stands alone. Every other address opens directly.
  const bare = path === "/" && !user && !welcomed;
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) || (href === "/settings" && path.startsWith("/account")) ? "page" : undefined);
  return (
    <div className={bare ? "shell bare" : "shell"}>
      <a className="skip" href="#main">{t("skip")}</a>
      {!bare && <header className="rail">
        <Link href="/" className="brand"><Logo /><span>Vorbelo</span></Link>
        <nav aria-label={t("main")}>
          <ul>
            {NAV.map(({ href, key, Icon }) => (
              <li key={href}><Link href={href} aria-current={current(href)}><Icon aria-hidden /><span>{t(key)}</span></Link></li>
            ))}
            {/* Five tabs fit on a phone; there the level strip and the footer carry these links. */}
            <li className="wide-only"><Link href="/voices" aria-current={current("/voices")}><AudioLines aria-hidden /><span>{voices("title")}</span></Link></li>
            {locale === "ro" && <li className="wide-only"><Link href="/videos" aria-current={current("/videos")}><SquarePlay aria-hidden /><span>Videoclipuri</span></Link></li>}
            <li className="wide-only"><Link href="/boosts" aria-current={current("/boosts")}><Zap aria-hidden /><span>{rewards("title")}</span></Link></li>
            <li className="wide-only"><Link href="/support" aria-current={current("/support")}><HeartHandshake aria-hidden /><span>{t("support")}</span></Link></li>
          </ul>
        </nav>
      </header>}
      <div className="page">
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="footer">
          <Link href="/support"><HeartHandshake aria-hidden />{t("support")}</Link>
          <Link href="/legal">{t("legal")}</Link>
          <Link href="/legal/privacy"><PrivacyLabel /></Link>
          <Link href="/legal/contact"><ContactLabel /></Link>
        </footer>
      </div>
    </div>
  );
}

const PrivacyLabel = () => useTranslations("legal")("privacy");
const ContactLabel = () => useTranslations("legal")("contact");

export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
