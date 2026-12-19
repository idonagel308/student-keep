import Link from "next/link";
import { getLang } from "@/lib/i18n/getLang";
import { t } from "@/lib/i18n/t";

export default async function NotFound() {
  const lang = await getLang();
  return (
    <div style={{ maxWidth: 560, paddingTop: 52 }}>
      <h1 style={{ fontSize: 32 }}>{t(lang, "notFoundTitle")}</h1>
      <p>{t(lang, "notFoundBody")}</p>
      <Link href="/" className="btn btn-primary">
        {t(lang, "notFoundHome")}
      </Link>
    </div>
  );
}
