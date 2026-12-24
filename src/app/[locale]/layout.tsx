import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/onest";
import "@/styles/tokens.css";
import "@/styles/app.css";
import { AppProvider } from "@/client/app-context";
import { ServiceWorker, Shell } from "@/client/shell";
import { getLanguage } from "@/core/languages";
import { WELCOME_COOKIE } from "@/core/welcome";
import { routing } from "@/i18n/routing";
import { currentUser } from "@/server/auth";
import { getCapabilities } from "@/server/capabilities";
import { env } from "@/server/env";
import { describe } from "@/server/http";

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: env.appUrl,
    title: { default: t("title"), template: "%s · Vorbelo" },
    description: t("description"),
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])) },
    appleWebApp: { capable: true, title: "Vorbelo" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5fb" },
    { media: "(prefers-color-scheme: dark)", color: "#10121f" },
  ],
};

// Applies the saved theme before first paint, so a dark page never flashes white, and keeps the choice about animations.
const THEME = `try{var p=JSON.parse(localStorage.getItem("lingua:prefs")||"{}"),d=document.documentElement.dataset;if(p.theme==="light"||p.theme==="dark")d.theme=p.theme;if(typeof p.motion==="boolean")d.motion=p.motion?"on":"off"}catch(e){}`;

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  // Guests never touch the database. If it is down, everyone continues as a guest.
  const user = await currentUser().catch((e) => {
    console.error("[lingua] session lookup failed", describe(e));
    return null;
  });
  const seenWelcome = (await cookies()).has(WELCOME_COOKIE);
  return (
    <html lang={locale} dir={getLanguage(locale).dir} suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <AppProvider caps={getCapabilities()} user={user && { id: user.id, email: user.email }} seenWelcome={seenWelcome}>
            <Shell>{children}</Shell>
          </AppProvider>
        </NextIntlClientProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
