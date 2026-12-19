/* eslint-disable @typescript-eslint/no-explicit-any -- loose Prisma-shaped fakes */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
const hdrs = vi.hoisted(() => ({ current: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => hdrs.current }));

// Minimal in-memory stand-in for the rate_limits table.
type Row = { key: string; count: number; windowAt: Date };
const rows = new Map<string, Row>();
vi.mock("@/lib/prisma", () => ({
  prisma: {
    rateLimit: {
      updateMany: async ({ where, data }: any) => {
        const row = rows.get(where.key);
        if (!row || !(row.windowAt < where.windowAt.lt)) return { count: 0 };
        Object.assign(row, data);
        return { count: 1 };
      },
      upsert: async ({ where, create, update }: any) => {
        const row = rows.get(where.key);
        if (!row) {
          rows.set(where.key, { ...create });
          return { ...create };
        }
        row.count += update.count.increment;
        return { ...row }; // a copy, like a real DB read, not a live reference
      },
      deleteMany: async ({ where }: any) => {
        if (where.key) rows.delete(where.key);
        return { count: 0 };
      },
    },
  },
}));

import { checkRateLimit, recordAttempt, getClientIp, limiterErrorMessage } from "./rateLimit";

beforeEach(() => {
  rows.clear();
  hdrs.current = new Headers();
});

describe("checkRateLimit", () => {
  it("allows 8 attempts, then blocks the 9th", async () => {
    for (let i = 0; i < 8; i++) await checkRateLimit("login:a@b.c");
    await expect(checkRateLimit("login:a@b.c")).rejects.toThrow("Too many attempts");
  });

  it("counts a parallel burst fully: no more than 8 get through", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 30 }, () => checkRateLimit("login:burst"))
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(8);
  });

  it("starts a fresh window once the old one expired", async () => {
    for (let i = 0; i < 9; i++) await checkRateLimit("k").catch(() => {});
    rows.get("k")!.windowAt = new Date(Date.now() - 16 * 60 * 1000);
    await expect(checkRateLimit("k")).resolves.toBeUndefined();
    expect(rows.get("k")!.count).toBe(1);
  });

  it("a successful attempt gives the budget back", async () => {
    for (let i = 0; i < 8; i++) await checkRateLimit("k2");
    await recordAttempt("k2", true);
    await expect(checkRateLimit("k2")).resolves.toBeUndefined();
  });
});

describe("getClientIp", () => {
  it("uses a valid x-real-ip, else the rightmost forwarded hop, else 'unknown'", async () => {
    hdrs.current = new Headers({ "x-real-ip": " 203.0.113.9 ", "x-forwarded-for": "1.1.1.1, 2.2.2.2" });
    expect(await getClientIp()).toBe("203.0.113.9");
    hdrs.current = new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" });
    expect(await getClientIp()).toBe("2.2.2.2");
    hdrs.current = new Headers();
    expect(await getClientIp()).toBe("unknown");
  });

  it("ignores header values that are not IP addresses (bounded key, no spoofed text)", async () => {
    hdrs.current = new Headers({ "x-real-ip": "x".repeat(5000), "x-forwarded-for": "not-an-ip" });
    expect(await getClientIp()).toBe("unknown");
  });
});

describe("limiterErrorMessage", () => {
  it("passes the limiter's own message, hides everything else", async () => {
    for (let i = 0; i < 8; i++) await checkRateLimit("m");
    const limit = await checkRateLimit("m").catch((e) => e);
    expect(limiterErrorMessage(limit)).toContain("Too many attempts");
    expect(limiterErrorMessage(new Error("Invalid `prisma.rateLimit.upsert()` invocation: index row size"))).toBe(
      "Please try again later."
    );
    expect(limiterErrorMessage("boom")).toBe("Please try again later.");
  });
});
