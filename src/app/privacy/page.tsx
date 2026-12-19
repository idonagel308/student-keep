import type { Metadata } from "next";
import { getLang } from "@/lib/i18n/getLang";
import { privacyContent } from "@/lib/privacyContent";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy note - Student Keep",
};

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const lang = await getLang();
  return <LegalPage content={privacyContent[lang]} />;
}
