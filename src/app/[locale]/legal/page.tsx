import { getTranslations } from "next-intl/server";
import { LEGAL_DOCS } from "@/content/legal/types";
import { Link } from "@/i18n/navigation";

export async function generateMetadata() {
  return { title: (await getTranslations("legal"))("title") };
}

export default async function Page() {
  const t = await getTranslations("legal");
  return (
    <div className="prose">
      <h1>{t("title")}</h1>
      <p className="lead">{t("intro")}</p>
      <nav aria-label={t("title")} className="doc-list">
        {[...LEGAL_DOCS, "licenses" as const].map((d) => <Link key={d} href={`/legal/${d}`}>{t(d)}</Link>)}
      </nav>
    </div>
  );
}
