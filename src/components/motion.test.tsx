// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "./ThemeToggle";
import { AuthForm } from "./AuthForm";
import { click, render, submit } from "@/test/dom";

const css = readFileSync("src/app/globals.css", "utf8");
const rule = (selector: string) => css.slice(css.indexOf(selector), css.indexOf("}", css.indexOf(selector)));

describe("theme button icon", () => {
  it("shows the mode it will switch to and swaps when the theme changes", async () => {
    const c = await render(<ThemeToggle lang="en" />);
    const icon = () => c.querySelector(".theme-icon")!;
    expect(icon().querySelectorAll("svg")).toHaveLength(2);
    const before = icon().getAttribute("data-next");
    await click(c.querySelector("button")!);
    expect(icon().getAttribute("data-next")).not.toBe(before);
  });
});

describe("a refused sign-in", () => {
  const animate = vi.fn();
  const refused = async (reduced: boolean) => {
    HTMLElement.prototype.animate = animate;
    window.matchMedia = ((q: string) => ({ matches: reduced && q.includes("reduce") })) as never;
    const c = await render(<AuthForm mode="login" lang="en" action={async () => ({ error: "Incorrect email or password." })} />);
    c.querySelectorAll("input").forEach((i) => i.removeAttribute("required"));
    await submit(c.querySelector("form")!);
  };
  afterEach(() => animate.mockClear());

  it("shakes the button sideways", async () => {
    await refused(false);
    expect(JSON.stringify(animate.mock.calls[0][0])).toContain("translateX");
  });

  it("stays still under reduced motion", async () => {
    await refused(true);
    expect(animate).not.toHaveBeenCalled();
  });
});

describe("stylesheet motion", () => {
  it("presses buttons in by 3%", () => {
    expect(rule(".btn:active:not(:disabled)")).toContain("scale(0.97)");
  });

  it("fades dialogs in, with opacity only for reduced motion", () => {
    expect(css).toContain("@keyframes dialog-rise");
    const reduced = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain("animation-name: dialog-fade");
  });
});
