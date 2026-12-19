// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { HomeworkItem } from "./HomeworkItem";
import { buttonByText, click, render } from "@/test/dom";

vi.mock("@/app/actions/homework", () => ({
  updateHomework: vi.fn(),
  toggleHomework: vi.fn(),
  deleteHomework: vi.fn(),
  removeHomeworkFile: vi.fn(),
}));

const hw = (over: object) =>
  ({
    id: "h1",
    courseId: "c1",
    name: "Set 1",
    details: null,
    dueDate: new Date(Date.now() - 10 * 864e5),
    completed: false,
    answerText: null,
    assignmentFileUrl: null,
    assignmentFileName: null,
    answerFileUrl: null,
    answerFileName: null,
    ...over,
  }) as never;

describe("a homework item's due line", () => {
  it("says overdue while the work is still open", async () => {
    const c = await render(<HomeworkItem hw={hw({})} lang="en" />);
    expect(c.textContent).toContain("overdue");
  });

  it("drops the overdue warning once the work is done", async () => {
    const c = await render(<HomeworkItem hw={hw({ completed: true })} lang="en" />);
    expect(c.textContent).not.toContain("overdue");
  });
});

describe("deleting homework", () => {
  it("is offered inside the edit dialog", async () => {
    const c = await render(<HomeworkItem hw={hw({})} lang="en" />);
    await click(c.querySelector('button[aria-label="Edit Set 1"]')!);
    expect(buttonByText("Delete", document.body)).toBeTruthy();
  });
});
