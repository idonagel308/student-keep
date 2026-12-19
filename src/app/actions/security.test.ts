/* eslint-disable @typescript-eslint/no-explicit-any -- loose Prisma-shaped fakes */
import { describe, it, expect, vi, beforeEach } from "vitest";

const m = vi.hoisted(() => ({
  checkRateLimit: vi.fn(async () => {}),
  prisma: {
    user: { findUnique: vi.fn(async () => null), delete: vi.fn((a: any) => ({ op: "user.delete", a })) },
    signupRequest: { deleteMany: vi.fn((a: any) => ({ op: "signupRequest.deleteMany", a })) },
    semester: { count: vi.fn(async () => 0), create: vi.fn(async () => ({})) },
    $transaction: vi.fn(async (ops: any[]) => ops),
  },
  user: { id: "u1", email: "me@x.com", googleRefreshToken: null } as any,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("bcryptjs", () => ({ default: { hash: async () => "h", compare: async () => false } }));
vi.mock("@/lib/prisma", () => ({ prisma: m.prisma }));
vi.mock("@/lib/session", () => ({ createSession: vi.fn(), deleteSession: vi.fn() }));
vi.mock("@/lib/google/auth", () => ({ getValidAccessToken: vi.fn(), revokeGoogleToken: vi.fn() }));
vi.mock("@/lib/cleanup", () => ({
  collectFileUrls: vi.fn(async () => []),
  deleteFiles: vi.fn(),
  deleteGoogleItems: vi.fn(),
}));
vi.mock("@/lib/rateLimit", () => ({
  checkRateLimit: m.checkRateLimit,
  recordAttempt: vi.fn(),
  getClientIp: async () => "203.0.113.9",
  limiterErrorMessage: () => "Please try again later.",
}));
vi.mock("@/lib/dal", () => ({
  getCurrentUser: vi.fn(),
  requireUser: async () => m.user,
  assertOwnsSemester: vi.fn(),
}));
vi.mock("@/lib/signupCode", () => ({ redeemSignupCode: vi.fn() }));

import { login, deleteAccount } from "./auth";
import { createSemester } from "./semesters";
import { MAX_SEMESTERS_PER_USER } from "@/lib/inputLimits";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => vi.clearAllMocks());

describe("login", () => {
  it("counts every attempt against a per-IP bucket across all emails", async () => {
    await login(undefined, form({ email: "a@x.com", password: "wrong-password" }));
    expect(m.checkRateLimit).toHaveBeenCalledWith("login-ip:203.0.113.9", 30);
  });

  it("rejects an impossible email or password before any limiter, DB or bcrypt work", async () => {
    const r1 = await login(undefined, form({ email: "a@x.com\nApprove: x", password: "pw" }));
    const r2 = await login(undefined, form({ email: "a@x.com", password: "x".repeat(73) }));
    expect(r1).toEqual({ error: "Incorrect email or password." });
    expect(r2).toEqual({ error: "Incorrect email or password." });
    expect(m.checkRateLimit).not.toHaveBeenCalled();
    expect(m.prisma.user.findUnique).not.toHaveBeenCalled();
  });
});

describe("deleteAccount", () => {
  it("deletes the user and their signup request together", async () => {
    await deleteAccount();
    const ops = (m.prisma.$transaction.mock.calls[0] as any)[0];
    expect(ops.map((o: any) => o.op)).toEqual(["user.delete", "signupRequest.deleteMany"]);
    expect(m.prisma.signupRequest.deleteMany).toHaveBeenCalledWith({ where: { email: "me@x.com" } });
  });
});

describe("createSemester", () => {
  const valid = { name: "Spring", startDate: "2026-03-01", endDate: "2026-07-01" };

  it("refuses a semester past the per-user cap", async () => {
    m.prisma.semester.count.mockResolvedValueOnce(MAX_SEMESTERS_PER_USER);
    expect(await createSemester(undefined, form(valid))).toEqual({
      error: `You can have at most ${MAX_SEMESTERS_PER_USER} semesters.`,
    });
    expect(m.prisma.semester.create).not.toHaveBeenCalled();
  });

  it("rejects a date outside 2000-2100", async () => {
    const r = await createSemester(undefined, form({ ...valid, endDate: "2999-01-01" }));
    expect(r).toEqual({ error: "End date must be between 2000 and 2100." });
  });
});
