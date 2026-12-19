import { describe, it, expect } from "vitest";
import { buildWeekDays, groupByCalendarDay, layoutTimed, termWeek, timeBounds, type WeekCalendarItem } from "./weekCalendar";

function item(overrides: Partial<WeekCalendarItem>): WeekCalendarItem {
  return {
    id: "1",
    type: "lecture",
    date: new Date(2026, 6, 27),
    courseName: "Algorithms",
    label: "Test",
    href: "/courses/1",
    color: null,
    ...overrides,
  };
}

describe("buildWeekDays", () => {
  const weekStart = new Date(2026, 6, 27); // Monday, Jul 27 2026

  it("returns 7 consecutive days starting at weekStart", () => {
    const days = buildWeekDays(weekStart, []);
    expect(days).toHaveLength(7);
    expect(days[0].date.getDate()).toBe(27);
    expect(days[6].date.getDate()).toBe(2); // Aug 2
  });

  it("buckets an item into the day matching its calendar date", () => {
    const days = buildWeekDays(weekStart, [item({ id: "a", date: new Date(2026, 6, 29) })]);
    expect(days[0].items).toHaveLength(0);
    expect(days[2].items).toHaveLength(1); // Wed Jul 29
    expect(days[2].items[0].id).toBe("a");
  });

  it("ignores an item outside the 7-day window", () => {
    const days = buildWeekDays(weekStart, [item({ id: "old", date: new Date(2026, 6, 20) })]);
    expect(days.every((d) => d.items.length === 0)).toBe(true);
  });

  it("keeps multiple items on the same day, sorted by time", () => {
    const late = item({ id: "late", date: new Date(2026, 6, 29, 18, 0) });
    const early = item({ id: "early", date: new Date(2026, 6, 29, 8, 0) });
    const days = buildWeekDays(weekStart, [late, early]);
    expect(days[2].items.map((i) => i.id)).toEqual(["early", "late"]);
  });

  it("handles a heavy day (3 homework + 1 lecture) without dropping any", () => {
    const wed = new Date(2026, 6, 29);
    const items = [
      item({ id: "l1", type: "lecture", date: wed }),
      item({ id: "h1", type: "homework", date: wed }),
      item({ id: "h2", type: "homework", date: wed }),
      item({ id: "h3", type: "homework", date: wed }),
    ];
    const days = buildWeekDays(weekStart, items);
    expect(days[2].items).toHaveLength(4);
  });

  it("orders a day's items by clock time, with untimed items last", () => {
    const wed = new Date(2026, 6, 29);
    const days = buildWeekDays(weekStart, [
      item({ id: "hw", type: "homework", date: wed }),
      item({ id: "late", date: wed, time: "14:00" }),
      item({ id: "early", date: wed, time: "08:30" }),
      item({ id: "none", date: wed }),
    ]);
    expect(days[2].items.map((i) => i.id)).toEqual(["early", "late", "hw", "none"]);
  });
});

describe("groupByCalendarDay", () => {
  it("groups consecutive rows that share a calendar day, keeping order", () => {
    const rows = [
      { id: "a", d: new Date(2026, 6, 28, 9, 0) },
      { id: "b", d: new Date(2026, 6, 28, 14, 0) },
      { id: "c", d: new Date(2026, 6, 30, 10, 0) },
    ];
    const groups = groupByCalendarDay(rows, (r) => r.d);
    expect(groups).toHaveLength(2);
    expect(groups[0].rows.map((r) => r.id)).toEqual(["a", "b"]);
    expect(groups[1].rows.map((r) => r.id)).toEqual(["c"]);
  });

  it("returns no groups for no rows", () => {
    expect(groupByCalendarDay([], () => new Date())).toEqual([]);
  });
});

describe("timeBounds", () => {
  it("defaults to 08:00-18:00 when nothing is timed", () => {
    expect(timeBounds([item({})])).toEqual({ startHour: 8, endHour: 18 });
  });

  it("widens to whole hours around early and late items", () => {
    const early = item({ time: "07:30", endTime: "09:00" });
    const late = item({ time: "18:00", endTime: "20:15" });
    expect(timeBounds([early, late])).toEqual({ startHour: 7, endHour: 21 });
  });

  it("gives an item with no end time one hour", () => {
    expect(timeBounds([item({ time: "19:00" })])).toEqual({ startHour: 8, endHour: 20 });
  });
});

describe("termWeek", () => {
  const start = new Date(2026, 9, 24);
  const end = new Date(2027, 1, 6);

  it("numbers the week the date falls in, counting from 1", () => {
    expect(termWeek(start, end, new Date(2026, 9, 24)).week).toBe(1);
    expect(termWeek(start, end, new Date(2026, 11, 19)).week).toBe(9);
  });

  it("counts whole weeks in the term", () => {
    expect(termWeek(start, end, start).total).toBe(15);
  });

  it("keeps the week inside the term", () => {
    expect(termWeek(start, end, new Date(2026, 0, 1)).week).toBe(1);
    expect(termWeek(start, end, new Date(2027, 5, 1)).week).toBe(15);
  });
});

describe("layoutTimed", () => {
  it("keeps items that do not overlap in one full-width column", () => {
    const a = item({ id: "a", time: "09:00", endTime: "10:00" });
    const b = item({ id: "b", time: "10:00", endTime: "11:00" });
    const out = layoutTimed([a, b]);
    expect(out.map((o) => [o.col, o.cols])).toEqual([[0, 1], [0, 1]]);
  });

  it("puts overlapping items side by side", () => {
    const a = item({ id: "a", time: "09:00", endTime: "11:00" });
    const b = item({ id: "b", time: "10:00", endTime: "12:00" });
    const out = layoutTimed([a, b]);
    expect(out.map((o) => [o.col, o.cols])).toEqual([[0, 2], [1, 2]]);
  });

  it("skips items with no time", () => {
    expect(layoutTimed([item({})])).toEqual([]);
  });
});
