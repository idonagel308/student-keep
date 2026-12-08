import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  const block = css.slice(start, css.indexOf("\n}", start + 1));
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], m[2]]));
}
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const light = tokens(":root");
const dark = { ...light, ...tokens(':root[data-theme="dark"]') };

describe.each([
  ["light", light],
  ["dark", dark],
])("%s theme contrast", (_name, t) => {
  it.each(["--color-bg", "--color-surface"])("control borders stand out on %s (3:1)", (surface) => {
    expect(ratio(t["--color-control-border"] ?? "#cccccc", t[surface])).toBeGreaterThanOrEqual(3);
  });
  it.each(["--color-accent", "--color-accent-2", "--color-neutral-500", "--color-neutral-600"])(
    "%s text is readable on the surface (4.5:1)",
    (name) => {
      expect(ratio(t[name], t["--color-surface"])).toBeGreaterThanOrEqual(4.5);
    }
  );
});
