import type { Metadata } from "next";
import { getLang } from "@/lib/i18n/getLang";
import { termsContent } from "@/lib/termsContent";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of use - Student Keep",
};

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const lang = await getLang();
  return <LegalPage content={termsContent[lang]} />;
}
