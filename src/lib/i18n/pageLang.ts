import type { Lang } from "./dictionary";

/** The page's language, for client code that isn't handed `lang` as a prop. */
export function pageLang(): Lang {
  return typeof document !== "undefined" && document.documentElement.lang === "he" ? "he" : "en";
}
