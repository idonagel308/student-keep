// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { WeekCalendar } from "./WeekCalendar";
import { SemesterPace } from "./SemesterPace";
import { render } from "@/test/dom";
import type { WeekCalendarItem } from "@/lib/weekCalendar";

const weekStart = new Date(2026, 11, 13); // Sunday
const base = { href: "/courses/1", color: "#6366f1", label: "x" };
const items: WeekCalendarItem[] = [
  { ...base, id: "l1", type: "lecture", date: new Date(2026, 11, 14), courseName: "Linear Algebra", time: "10:00", endTime: "12:00" },
  { ...base, id: "l2", type: "lecture", date: new Date(2026, 11, 15), courseName: "Untimed Course" },
  { ...base, id: "h1", type: "homework", date: new Date(2026, 11, 18), courseName: "Data Structures", label: "Problem set 2" },
];

describe("week grid", () => {
  it("places a timed lecture as a block sized by its hours", async () => {
    const c = await render(<WeekCalendar weekStart={weekStart} items={items} lang="en" title="Week" summary="" />);
    const block = c.querySelector<HTMLElement>(".wk-block")!;
    expect(block.textContent).toContain("Linear Algebra");
    // 08:00 start of grid, 10:00 class: 2 hours down, 2 hours tall, minus a 4px gap
    expect(block.style.top).toBe("88px");
    expect(block.style.height).toBe("84px");
  });

  it("puts deadlines and untimed lectures in the day header, not the grid", async () => {
    const c = await render(<WeekCalendar weekStart={weekStart} items={items} lang="en" title="Week" summary="" />);
    const lines = [...c.querySelectorAll(".wk-head .wk-line")].map((l) => l.textContent);
    expect(lines).toEqual(["Untimed Course", "Problem set 2"]);
    expect(c.querySelectorAll(".wk-block")).toHaveLength(1);
  });

  it("lists only the days that have something, for phones", async () => {
    const c = await render(<WeekCalendar weekStart={weekStart} items={items} lang="en" title="Week" summary="" />);
    expect(c.querySelectorAll(".wk-list-day")).toHaveLength(3);
  });
});

describe("pace panel", () => {
  const course = (watched: number, total: number) =>
    ({
      id: "c",
      lectures: Array.from({ length: total }, (_, i) => ({ id: String(i), watched: i < watched, scheduledDate: new Date(2026, 10, 1 + i) })),
      homework: [],
    }) as never;

  it("shows the gap between done and due when behind, and a week tick per week", async () => {
    const semester = { startDate: new Date(2026, 9, 24), endDate: new Date(2027, 1, 6), courses: [course(2, 8)] };
    const c = await render(<SemesterPace semester={semester} now={new Date(2026, 11, 19)} lang="en" />);
    expect(c.querySelector(".pace-gap")).not.toBeNull();
    expect(c.querySelectorAll(".pace-weeks > span")).toHaveLength(15);
    expect(c.querySelector(".pace-weeks > span[data-now]")!.textContent).toBe("9");
  });
});
