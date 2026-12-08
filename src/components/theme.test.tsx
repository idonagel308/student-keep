// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { describe, it, expect, vi } from "vitest";
import { render, click, buttonByText } from "@/test/dom";
import { ThemeToggle } from "./ThemeToggle";
import { Settings } from "./Settings";

vi.mock("@/app/actions/settings", () => ({ setLanguage: vi.fn(), setGoogleSyncPreferences: vi.fn(), setDegreeSettings: vi.fn(), disconnectGoogleCalendar: vi.fn() }));
vi.mock("@/app/actions/auth", () => ({ logout: vi.fn(), deleteAccount: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/" }));

describe("theme", () => {
  it("keeps the header button and the Settings buttons in step", async () => {
    const view = await render(
      <>
        <ThemeToggle lang="en" />
        <Settings lang="en" user={{ name: "A", email: "a@example.com" }} degreeName="" creditsRequired={null} google={{ connected: false, syncLectures: false, syncHomework: false, syncExams: false }} />
      </>
    );
    const toggle = () => view.querySelector<HTMLButtonElement>('button[aria-label^="Switch"]')!;
    const seg = (text: string) => buttonByText(text, document.querySelector('[role="dialog"]')!);
    await click(view.querySelector('button[aria-label="Settings"]')!);
    await click(seg("Night"));
    expect(toggle().getAttribute("aria-label")).toBe("Switch to light theme");
    expect(seg("Night").getAttribute("aria-pressed")).toBe("true");
    await click(toggle());
    expect(seg("Day").getAttribute("aria-pressed")).toBe("true");
    expect(seg("Night").getAttribute("aria-pressed")).toBe("false");
  });

  it("dims behind dialogs in both themes", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const rule = css.slice(css.indexOf(".dialog-backdrop {"), css.indexOf("}", css.indexOf(".dialog-backdrop {")));
    // neutral-900 turns light grey in dark mode
    expect(rule).not.toContain("--color-neutral");
  });
});

describe("Settings avatar", () => {
  it("keeps an emoji initial whole", async () => {
    const view = await render(
      <Settings lang="en" user={{ name: "👩🏽‍💻 Priya", email: "p@example.com" }} degreeName="" creditsRequired={null} google={{ connected: false, syncLectures: false, syncHomework: false, syncExams: false }} />
    );
    await click(view.querySelector('button[aria-label="Settings"]')!);
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain("👩🏽‍💻👩🏽‍💻 Priya");
  });
});
