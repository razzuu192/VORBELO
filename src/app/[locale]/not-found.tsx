import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("common");
  return <><h1>404</h1><p>{t("notFound")}</p><Link className="btn primary" href="/">{t("goHome")}</Link></>;
}
