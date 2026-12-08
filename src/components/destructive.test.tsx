// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LectureRow } from "./LectureRow";
import { HomeworkItem } from "./HomeworkItem";
import { ScheduleWeeklyButton } from "./ScheduleWeeklyButton";
import { removeHomeworkFile } from "@/app/actions/homework";
import { cancelLecture, removeLectureSummary, scheduleLecturesWeekly } from "@/app/actions/lectures";
import { buttonByText, click, render, submit } from "@/test/dom";

vi.mock("@/app/actions/lectures", () => ({
  toggleLecture: vi.fn(),
  uploadLectureSummary: vi.fn(),
  removeLectureSummary: vi.fn(),
  updateLecture: vi.fn(),
  cancelLecture: vi.fn(),
  scheduleLecturesWeekly: vi.fn(),
}));
vi.mock("@/app/actions/homework", () => ({
  updateHomework: vi.fn(),
  toggleHomework: vi.fn(),
  deleteHomework: vi.fn(),
  removeHomeworkFile: vi.fn(),
}));

const confirm = vi.spyOn(window, "confirm");
beforeEach(() => {
  vi.clearAllMocks();
  confirm.mockReturnValue(false);
});

const lecture = {
  id: "l1",
  courseId: "c1",
  number: 1,
  title: null,
  watched: false,
  scheduledDate: null,
  startTime: null,
  endTime: null,
  summaryFileUrl: "/api/files/x.pdf",
  summaryFileName: "x.pdf",
} as never;

const homework = {
  id: "h1",
  courseId: "c1",
  name: "Set 1",
  details: null,
  dueDate: null,
  completed: false,
  answerText: null,
  assignmentFileUrl: "/api/files/a.pdf",
  assignmentFileName: "a.pdf",
  answerFileUrl: null,
  answerFileName: null,
} as never;

describe("removing an uploaded file", () => {
  it("asks first for a lecture summary", async () => {
    const c = await render(<LectureRow lecture={lecture} courseTime={{ startTime: null, endTime: null }} lang="en" />);
    await click(c.querySelector('button[aria-label="Remove summary"]')!);
    expect(confirm).toHaveBeenCalledOnce();
    expect(removeLectureSummary).not.toHaveBeenCalled();
  });

  it("asks first for a homework file", async () => {
    const c = await render(<HomeworkItem hw={homework} lang="en" />);
    await click(c.querySelector('button[aria-label^="Remove assignment"]')!);
    expect(confirm).toHaveBeenCalledOnce();
    expect(removeHomeworkFile).not.toHaveBeenCalled();
  });
});

describe("cancelling a class from the edit dialog", () => {
  it("closes the dialog, whose date is now out of date", async () => {
    confirm.mockReturnValue(true);
    const dated = { ...(lecture as object), scheduledDate: new Date("2027-01-01T12:00:00Z") } as never;
    const c = await render(<LectureRow lecture={dated} courseTime={{ startTime: null, endTime: null }} lang="en" />);
    await click(c.querySelector('button[aria-label="Edit lecture 1"]')!);
    await click(buttonByText("Class was cancelled", document.body));
    expect(cancelLecture).toHaveBeenCalledOnce();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe("re-dating all lectures", () => {
  async function apply(hasDates: boolean) {
    const c = await render(<ScheduleWeeklyButton courseId="c1" intervalWeeks={1} hasDates={hasDates} lang="en" />);
    await click(buttonByText("Schedule weekly", c));
    c.querySelector<HTMLInputElement>('input[type="date"]')!.value = "2027-01-01";
    await submit(c.querySelector("form")!);
    return c;
  }

  it("asks before replacing existing dates", async () => {
    await apply(true);
    expect(confirm).toHaveBeenCalledOnce();
    expect(scheduleLecturesWeekly).not.toHaveBeenCalled();
  });

  it("closes the form once the dates are applied", async () => {
    confirm.mockReturnValue(true);
    const c = await apply(true);
    expect(scheduleLecturesWeekly).toHaveBeenCalledOnce();
    expect(c.querySelector("form")).toBeNull();
  });

  it("doesn't ask when no lecture has a date yet", async () => {
    await apply(false);
    expect(confirm).not.toHaveBeenCalled();
    expect(scheduleLecturesWeekly).toHaveBeenCalledOnce();
  });
});
