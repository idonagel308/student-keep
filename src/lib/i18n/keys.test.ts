// The dictionary is typed Record<string, …>, so a misspelled key compiles and
// renders as nothing. Every literal key used in the app must exist in both.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { dictionary } from "./dictionary";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === "generated" ? [] : files(join(dir, e.name))) : [join(dir, e.name)]
  );

describe("dictionary keys", () => {
  const used = files("src")
    .filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."))
    .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/\bt\([^()"]*(?:\(\))?, "(\w+)"/g)].map((m) => m[1]));

  it("finds the calls", () => expect(used.length).toBeGreaterThan(100));

  it.each(["en", "he"] as const)("has every key in %s", (lang) => {
    expect([...new Set(used.filter((k) => dictionary[lang][k] === undefined))]).toEqual([]);
  });
});
