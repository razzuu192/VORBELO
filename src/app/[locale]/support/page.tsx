import { ExternalLink } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { env } from "@/server/env";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("support") };
}

export default async function Page() {
  const t = await getTranslations("support");
  const { donations } = env;
  return (
    <article className="prose">
      <h1>{t("title")}</h1>
      <p className="lead">{t("p1")}</p>
      <p>{t("p2")}</p>
      <p>{t("p3")}</p>
      <p><strong>{t("p4")}</strong></p>
      {donations.map(({ service, site, href }) => (
        <div key={service}>
          <a className="btn primary" href={href} rel="noopener noreferrer" target="_blank">{t("button", { service })}<ExternalLink aria-hidden /></a>
          <p className="hint">{t("leaves", { site })}</p>
        </div>
      ))}
      {!donations.length && <p className="notice">{t("notReady")}</p>}
      <h2>{t("other")}</h2>
      <ul><li>{t("o1")}</li><li>{t("o2")}</li></ul>
    </article>
  );
}
