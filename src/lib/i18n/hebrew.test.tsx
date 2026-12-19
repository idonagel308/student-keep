import { readFileSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { dueLabel, formatDate, formatDayMonth } from "@/lib/format";
import { translateMessage } from "./errors";
import { describeSyncResult } from "@/lib/google/batch";
import { describeGoogleError } from "@/lib/google/errors";
import { HomeworkForm } from "@/components/forms/HomeworkForm";

describe("due labels and dates", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8, 12));
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const day = (n: number) => new Date(2026, 11, 8 + n, 12);

  it("counts calendar days and says tomorrow", () => {
    expect([-2, -1, 0, 1, 3].map((n) => dueLabel(day(n), "en"))).toEqual([
      "2 days overdue",
      "1 day overdue",
      "Due today",
      "Due tomorrow",
      "Due in 3 days",
    ]);
  });
  it("is in Hebrew on a Hebrew page", () => {
    expect(dueLabel(day(1), "he")).toBe("להגשה מחר");
    expect(formatDate(day(0), "he")).toMatch(/^8 \S*[א-ת]\S* 2026$/);
    expect(formatDayMonth(day(0), "he")).toMatch(/[א-ת]/);
    expect(formatDate(day(0), "en")).toBe("Dec 8, 2026");
  });
});

describe("messages from the server", () => {
  const files = [
    ...readdirSync("src/app/actions").map((f) => `src/app/actions/${f}`),
    ...["blob", "lectureTime", "inputLimits", "semesterDates", "rateLimit", "courseScheduling"].map((f) => `src/lib/${f}.ts`),
  ];
  // Messages for broken requests ("Missing x id.") can't come from the UI.
  const literals = files
    .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/(?:error:|message:|new Error\(|\?\s*err\.message\s*:)\s*"([^"]+)"/g)].map((m) => m[1]))
    .filter((m) => !m.startsWith("Missing "));

  it("finds the messages", () => {
    expect(literals.length).toBeGreaterThan(25);
  });
  it.each([...new Set(literals)])("translates: %s", (message) => {
    expect(translateMessage(message, "he")).toMatch(/[א-ת]/);
    expect(translateMessage(message, "en")).toBe(message);
  });
  it.each([
    "Name must be 200 characters or fewer.",
    "Start date is not a valid date.",
    "Credits required must be a number between 0 and 1000.",
    "Password must be at least 8 characters.",
    "Password must be at most 72 bytes.",
    "Total lectures must be between 0 and 200.",
    "Due date must be between 2000 and 2100.",
    "You can have at most 50 semesters.",
    "You can have at most 200 courses.",
  ])("translates a filled-in message: %s", (message) => {
    expect(translateMessage(message, "he")).toMatch(/[א-ת]/);
  });
  it("translates the Google sync summary and errors", () => {
    const counts = { created: 2, updated: 1, removed: 1, unchanged: 3, failed: 1, firstError: null };
    const summary = `${describeSyncResult("Lectures", counts)}. ${describeSyncResult("Assignments", { ...counts, created: 0, updated: 0, removed: 0, unchanged: 0, failed: 0 })}.`;
    expect(translateMessage(summary, "he")).not.toMatch(/Lectures|Assignments|added|updated|removed|failed|nothing/);
    expect(translateMessage(describeGoogleError(new Error("(401)")), "he")).toMatch(/[א-ת]/);
  });
});

describe("Hebrew forms", () => {
  it("has no English placeholders", () => {
    const source = ["CourseForm", "SemesterForm", "HomeworkForm", "LectureForm"].map((f) => readFileSync(`src/components/forms/${f}.tsx`, "utf8")).join("");
    expect(source).not.toMatch(/placeholder="/);
    expect(renderToStaticMarkup(<HomeworkForm action={async () => undefined} courseId="c" title="t" triggerLabel="x" lang="he" />)).toContain("x");
  });
});
