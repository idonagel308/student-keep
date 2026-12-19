import { describe, it, expect } from "vitest";
import { withVerifyFullSsl } from "./dbUrl";

const base = "postgresql://u:p@ep-x.neon.tech/neondb";

describe("withVerifyFullSsl", () => {
  it("spells out verify-full for the modes pg already treats as verify-full", () => {
    for (const mode of ["prefer", "require", "verify-ca"]) {
      const out = new URL(withVerifyFullSsl(`${base}?sslmode=${mode}&channel_binding=require`)!);
      expect(out.searchParams.get("sslmode")).toBe("verify-full");
      expect(out.searchParams.get("channel_binding")).toBe("require");
    }
  });

  it("leaves other URLs alone", () => {
    expect(withVerifyFullSsl(undefined)).toBeUndefined();
    expect(withVerifyFullSsl(`${base}?sslmode=disable`)).toBe(`${base}?sslmode=disable`);
    expect(withVerifyFullSsl(base)).toBe(base);
    expect(withVerifyFullSsl("not a url")).toBe("not a url");
  });
});
