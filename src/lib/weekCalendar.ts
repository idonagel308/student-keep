import { timeToMinutes } from "./lectureTime";

export type WeekCalendarItem = {
  id: string;
  type: "lecture" | "homework";
  date: Date;
  /** The course this belongs to - the main text of a calendar chip. */
  courseName: string;
  /** Secondary text: the lecture's title (or "Lecture N"), or the homework's name. */
  label: string;
  /** Optional "HH:MM" start time - used to order a day's items and shown on the chip. */
  time?: string | null;
  /** Optional "HH:MM" end time; with `time` it sizes a lecture block in the week grid. */
  endTime?: string | null;
  href: string;
  color: string | null;
};

export type WeekCalendarDay = {
  date: Date;
  items: WeekCalendarItem[];
};

function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Buckets items into the 7 calendar days starting at `weekStart`. Items
 * outside that range (e.g. overdue homework from a prior week, already
 * shown separately) are silently dropped — this is purely a this-week view.
 */
export function buildWeekDays(weekStart: Date, items: WeekCalendarItem[]): WeekCalendarDay[] {
  const days: WeekCalendarDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    return { date, items: [] };
  });

  for (const item of items) {
    const day = days.find((d) => sameCalendarDay(d.date, item.date));
    day?.items.push(item);
  }

  for (const day of days) {
    day.items.sort(
      (a, b) =>
        a.date.getTime() - b.date.getTime() ||
        // Same day: timed items in clock order, untimed items (homework
        // due dates, lectures with no time) after them.
        (a.time ? timeToMinutes(a.time) : Infinity) - (b.time ? timeToMinutes(b.time) : Infinity)
    );
  }

  return days;
}

/**
 * Groups rows into consecutive per-calendar-day buckets, keeping the input
 * order. Uses the same day comparison as buildWeekDays so a list and the
 * week grid can never disagree about which day an item falls on. Expects
 * `rows` already sorted by date.
 */
export function groupByCalendarDay<T>(
  rows: T[],
  getDate: (row: T) => Date
): { date: Date; rows: T[] }[] {
  const groups: { date: Date; rows: T[] }[] = [];
  for (const row of rows) {
    const date = getDate(row);
    const last = groups[groups.length - 1];
    if (last && sameCalendarDay(last.date, date)) last.rows.push(row);
    else groups.push({ date, rows: [row] });
  }
  return groups;
}

/** Whole hours the week grid spans: 08:00-18:00, widened to fit any timed item. */
export function timeBounds(items: WeekCalendarItem[]): { startHour: number; endHour: number } {
  let startHour = 8;
  let endHour = 18;
  for (const item of items) {
    if (!item.time) continue;
    const start = timeToMinutes(item.time);
    const end = item.endTime ? Math.max(timeToMinutes(item.endTime), start + 1) : start + 60;
    startHour = Math.min(startHour, Math.floor(start / 60));
    endHour = Math.max(endHour, Math.ceil(end / 60));
  }
  return { startHour, endHour };
}

const DAY_MS = 86_400_000;

/** Which week of the term `now` is in (1-based, kept inside the term) and how many weeks it has. */
export function termWeek(start: Date, end: Date, now: Date): { week: number; total: number } {
  const days = (a: Date, b: Date) =>
    Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);
  const total = Math.max(1, Math.ceil(days(start, end) / 7));
  const week = Math.min(total, Math.max(1, Math.floor(days(start, now) / 7) + 1));
  return { week, total };
}

export type TimedBlock = { item: WeekCalendarItem; startMin: number; endMin: number; col: number; cols: number };

/**
 * Lays a day's timed items out for the week grid. Items that overlap in time
 * share the width, side by side; the rest take the full width. Untimed items
 * are left out (they go in the day's header).
 */
export function layoutTimed(items: WeekCalendarItem[]): TimedBlock[] {
  const blocks = items
    .filter((i) => i.time)
    .map((item) => {
      const startMin = timeToMinutes(item.time as string);
      const endMin = item.endTime ? Math.max(timeToMinutes(item.endTime), startMin + 1) : startMin + 60;
      return { item, startMin, endMin, col: 0, cols: 1 };
    })
    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

  // A cluster is a run of items chained by overlap; each gets the cluster's column count.
  let cluster: TimedBlock[] = [];
  let clusterEnd = -1;
  const close = () => {
    const cols = cluster.reduce((m, b) => Math.max(m, b.col + 1), 1);
    for (const b of cluster) b.cols = cols;
    cluster = [];
  };
  for (const b of blocks) {
    if (cluster.length && b.startMin >= clusterEnd) close();
    const taken = new Set(cluster.filter((o) => o.endMin > b.startMin).map((o) => o.col));
    while (taken.has(b.col)) b.col++;
    cluster.push(b);
    clusterEnd = Math.max(clusterEnd, b.endMin);
  }
  close();
  return blocks;
}
