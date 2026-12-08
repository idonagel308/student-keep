// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { CourseForm } from "./forms/CourseForm";
import { SemesterForm } from "./forms/SemesterForm";
import { HomeworkForm } from "./forms/HomeworkForm";
import { CourseGrade } from "./forms/CourseGrade";
import { Settings } from "./Settings";
import { DegreeCourseList } from "./DegreeCourseList";
import { ScheduleWeeklyButton } from "./ScheduleWeeklyButton";
import { buttonByText, click, render } from "@/test/dom";

vi.mock("@/app/actions/courses", () => ({ setCourseGrade: vi.fn() }));
vi.mock("@/app/actions/auth", () => ({ logout: vi.fn(), deleteAccount: vi.fn() }));
vi.mock("@/app/actions/settings", () => ({
  setLanguage: vi.fn(),
  setDegreeSettings: vi.fn(),
  setGoogleSyncPreferences: vi.fn(),
  disconnectGoogleCalendar: vi.fn(),
}));
vi.mock("@/app/actions/lectures", () => ({ scheduleLecturesWeekly: vi.fn() }));

const noop = async () => undefined;

/** Fields a screen reader would announce with no name at all. */
function unnamed() {
  return [...document.querySelectorAll<HTMLInputElement>("input:not([type=hidden]), textarea, select")]
    .filter((f) => !f.getAttribute("aria-label") && ![...(f.labels ?? [])].some((l) => l.textContent?.trim()))
    .map((f) => f.name || f.type);
}

async function openDialog(node: React.ReactNode, opener: string) {
  const c = await render(node);
  await click(buttonByText(opener, c));
}

describe("every field has a name", () => {
  it("course form", async () => {
    await openDialog(<CourseForm action={noop} semesterId="s" title="Add course" triggerLabel="Open" lang="en" />, "Open");
    expect(unnamed()).toEqual([]);
  });
  it("semester form", async () => {
    await openDialog(<SemesterForm action={noop} title="Add" triggerLabel="Open" lang="en" />, "Open");
    expect(unnamed()).toEqual([]);
  });
  it("homework form", async () => {
    await openDialog(<HomeworkForm action={noop} courseId="c" title="Add" triggerLabel="Open" lang="en" />, "Open");
    expect(unnamed()).toEqual([]);
  });
  it("grade form", async () => {
    await openDialog(<CourseGrade courseId="c" examScore={null} passGrade={false} examDate={null} lang="en" />, "Enter grade");
    expect(unnamed()).toEqual([]);
  });
  it("settings", async () => {
    const c = await render(
      <Settings lang="en" user={{ name: "A", email: "a@b.test" }} degreeName={null} creditsRequired={null} google={{ connected: true, syncLectures: false, syncHomework: false, syncExams: false }} />
    );
    await click(c.querySelector('button[aria-label="Settings"]')!);
    expect(unnamed()).toEqual([]);
  });
  it("course search and the weekly date", async () => {
    await render(<DegreeCourseList courses={[]} lang="en" />);
    const c = await render(<ScheduleWeeklyButton courseId="c" intervalWeeks={1} hasDates={false} lang="en" />);
    await click(buttonByText("Schedule weekly", c));
    expect(unnamed()).toEqual([]);
  });
});
