import { getTranslations } from "next-intl/server";
import packages from "@/generated/licenses.json";

export async function generateMetadata() {
  return { title: (await getTranslations("legal"))("licenses") };
}

export default async function Page() {
  const t = await getTranslations("legal");
  return (
    <article className="prose">
      <h1>{t("licenses")}</h1>
      <p>{t("licensesIntro")} <a href="/licenses.txt">licenses.txt</a></p>
      <div className="table-wrap" role="region" aria-label={t("licenses")} tabIndex={0}>
        <table>
          <thead><tr><th scope="col">{t("package")}</th><th scope="col">{t("version")}</th><th scope="col">{t("license")}</th></tr></thead>
          <tbody dir="ltr">
            {packages.map((p) => <tr key={`${p.name}@${p.version}`}><td>{p.name}</td><td>{p.version}</td><td>{p.license}</td></tr>)}
          </tbody>
        </table>
      </div>
    </article>
  );
}
