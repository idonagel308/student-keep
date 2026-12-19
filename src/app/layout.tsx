import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { IBM_Plex_Sans, IBM_Plex_Mono, IBM_Plex_Sans_Hebrew } from "next/font/google";
import "./globals.css";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SettingsTrigger } from "@/components/SettingsTrigger";
import { NavTabs } from "@/components/NavTabs";
import { Onboarding } from "@/components/Onboarding";
import { getLang } from "@/lib/i18n/getLang";
import { t } from "@/lib/i18n/t";
import { getCurrentUser } from "@/lib/dal";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Figures, times and meta lines.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Used for dir="rtl" (Hebrew); drawn to sit beside Plex Sans.
const plexHebrew = IBM_Plex_Sans_Hebrew({
  variable: "--font-plex-hebrew",
  subsets: ["latin", "hebrew"],
  weight: ["400", "500", "600"],
});

export const viewport: Viewport = { themeColor: "#f2f1ed" };

export const metadata: Metadata = {
  title: "Student Keep",
  description: "Track semesters, courses, lectures and homework.",
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = window.localStorage.getItem("theme");
    if (stored === "dark" || stored === "light") {
      document.documentElement.setAttribute("data-theme", stored);
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = await getLang();
  const dir = lang === "he" ? "rtl" : "ltr";
  const user = await getCurrentUser();

  return (
    <html
      lang={lang}
      dir={dir}
      className={`${plexSans.variable} ${plexMono.variable} ${plexHebrew.variable}`}
      suppressHydrationWarning
    >
      <body style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <header className="nav" style={{ maxWidth: 1280, margin: "0 auto", width: "100%" }}>
          <Link href="/" className="nav-brand">
            {t(lang, "brand")}
          </Link>
          {user && <NavTabs lang={lang} />}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginInlineStart: "auto" }}>
            <ThemeToggle lang={lang} />
            <SettingsTrigger lang={lang} />
          </div>
        </header>
        <main
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            width: "100%",
            flex: 1,
            padding: "0 22px 60px",
          }}
        >
          {children}
        </main>
        <footer
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            width: "100%",
            padding: "0 22px 28px",
            fontSize: 12.5,
            color: "var(--color-neutral-600)",
            display: "flex",
            gap: 16,
          }}
        >
          <Link href="/privacy">{t(lang, "privacyLink")}</Link>
          <Link href="/terms">{t(lang, "termsLink")}</Link>
        </footer>
        {user && !user.hasCompletedOnboarding && <Onboarding lang={lang} />}
      </body>
    </html>
  );
}
