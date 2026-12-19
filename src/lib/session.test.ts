import { randomBytes } from "node:crypto";
import { describe, it, expect, vi, afterEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));

import { encrypt, decrypt } from "./session";

// Generated per run so no key-shaped literal lives in the repo.
const TEST_SECRET = randomBytes(32).toString("base64");
const PLACEHOLDER = "generate_a_random_32_byte_base64_string"; // .env.example value
const user = { userId: "u1", tokenVersion: 0 };
const soon = new Date(Date.now() + 60_000);

afterEach(() => vi.unstubAllEnvs());

describe("SESSION_SECRET", () => {
  it("accepts a real random secret", async () => {
    vi.stubEnv("SESSION_SECRET", TEST_SECRET);
    expect(await decrypt(await encrypt(user, soon))).toEqual(user);
  });

  it("refuses the public .env.example placeholder", async () => {
    vi.stubEnv("SESSION_SECRET", PLACEHOLDER);
    await expect(encrypt(user, soon)).rejects.toThrow("placeholder");
  });

  it("refuses a short secret", async () => {
    vi.stubEnv("SESSION_SECRET", "short");
    await expect(encrypt(user, soon)).rejects.toThrow("too short");
  });
});

describe("session claims", () => {
  it("rejects a validly signed token that lacks the issuer and audience", async () => {
    const { SignJWT } = await import("jose");
    const secret = TEST_SECRET;
    vi.stubEnv("SESSION_SECRET", secret);
    const bare = await new SignJWT({ userId: "u1", tokenVersion: 0 })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(soon)
      .sign(new TextEncoder().encode(secret));
    expect(await decrypt(bare)).toBeNull();
  });
});
