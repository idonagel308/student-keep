// The Broadsheet polish rules, checked on the source so they don't creep back.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { dictionary } from "@/lib/i18n/dictionary";
import { ProgressRing } from "./ProgressRing";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === "generated" ? [] : files(join(dir, e.name))) : [join(dir, e.name)]
  );
const ui = files("src").filter((f) => /\.(tsx|css)$/.test(f) && !f.includes(".test."));

describe("polish", () => {
  it.each(["textTransform", "text-transform: uppercase", 'fontStyle: "italic"', "animate-in"])("no %s", (bad) => {
    expect(ui.filter((f) => readFileSync(f, "utf8").includes(bad))).toEqual([]);
  });

  it("keeps emoji out of interface text", () => {
    expect(JSON.stringify(dictionary, (_k, v) => (typeof v === "function" ? String(v) : v))).not.toMatch(/[📎✍✓]/u);
  });

  it("does not lift cards on hover", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).not.toContain("translateY(-3px)");
  });

  it("draws no arc at 0%", () => {
    expect(renderToStaticMarkup(<ProgressRing pct={0} />).match(/<circle/g)).toHaveLength(1);
  });
});

// Found by break-ui at 320px with 200-character names.
describe("worst-case data", () => {
  const css = readFileSync("src/app/globals.css", "utf8");

  it("lets an unbreakable name wrap instead of scrolling the page sideways", () => {
    expect(css).toMatch(/bdi[^{]*\{\s*overflow-wrap: anywhere;/);
  });

  it("never asks for a grid column wider than the screen", () => {
    const wide = ui.filter((f) => /minmax\(\d+px, 1fr\)/.test(readFileSync(f, "utf8")));
    expect(wide).toEqual([]);
  });

  it("lets the header controls wrap on very narrow screens", () => {
    expect(css).toMatch(/\.nav \{[^}]*flex-wrap: wrap;/);
  });
});
