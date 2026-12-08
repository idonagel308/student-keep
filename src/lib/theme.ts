"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

// The data-theme attribute (first set by the script in layout.tsx) is the one
// source of truth, so every theme control shows the same thing.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const current = (): Theme => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

export const useTheme = () => useSyncExternalStore(subscribe, current, (): Theme => "light");

/** Matches the phone's browser bar to the page background (see viewport in layout.tsx). */
export function syncThemeColor(theme: Theme) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#1a1918" : "#f3f2f2");
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  window.localStorage.setItem("theme", theme);
  syncThemeColor(theme);
}
