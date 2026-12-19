import Link from "next/link";
import { format } from "date-fns";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";
import { buildWeekDays, layoutTimed, timeBounds, type WeekCalendarItem } from "@/lib/weekCalendar";

// weekStart passed in from page.tsx is always the Sunday of the current
// week (date-fns startOfWeek(now, { weekStartsOn: 0 })) - this order must
// match that or every label is off by however many days the two
// conventions disagree by.
const DAY_KEYS = ["daySun", "dayMon", "dayTue", "dayWed", "dayThu", "dayFri", "daySat"] as const;

/** Keep in step with --hour in globals.css. */
const HOUR_PX = 44;

function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

function Dot({ color, square }: { color: string | null; square?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="wk-dot"
      style={{ background: color ?? "var(--color-accent)", borderRadius: square ? 2 : "50%" }}
    />
  );
}

/** A lecture with no time, or a homework deadline: a line in the day's header (or list on phones). */
function DayLine({ item }: { item: WeekCalendarItem }) {
  return (
    <Link
      href={item.href}
      className="wk-line"
      data-kind={item.type}
      title={[item.courseName, item.label].filter(Boolean).join(" · ")}
    >
      <Dot color={item.color} square={item.type === "lecture"} />
      <span dir="auto" className="clamp-3">
        <bdi>{item.type === "lecture" ? item.courseName : item.label}</bdi>
      </span>
    </Link>
  );
}

/**
 * The week as a time grid: lectures sit at their hours, deadlines and
 * untimed lectures sit in the day's header. Phones get a plain list of the
 * days that have something in them.
 */
export function WeekCalendar({
  weekStart,
  items,
  lang,
  title,
  summary,
}: {
  weekStart: Date;
  items: WeekCalendarItem[];
  lang: Lang;
  title: string;
  summary: string;
}) {
  const days = buildWeekDays(weekStart, items);
  const today = new Date();
  const { startHour, endHour } = timeBounds(items);
  const gridHeight = (endHour - startHour) * HOUR_PX;

  return (
    <section className="panel" style={{ padding: 0 }} aria-labelledby="wk-title">
      <div className="wk-title">
        <h2 id="wk-title">{title}</h2>
        <span>{summary}</span>
      </div>

      <div className="wk">
        <div className="wk-row wk-head">
          <div />
          {days.map((day, i) => {
            const isToday = sameCalendarDay(day.date, today);
            const lines = day.items.filter((it) => !it.time);
            return (
              <div key={i} className="wk-cell" data-today={isToday || undefined}>
                <div className="wk-dayname">
                  {t(lang, DAY_KEYS[i])} <b className="num">{format(day.date, "d")}</b>
                </div>
                <div className="wk-lines">
                  {lines.map((it) => (
                    <DayLine key={`${it.type}-${it.id}`} item={it} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="wk-row wk-body">
          <div className="wk-hours" aria-hidden="true">
            {Array.from({ length: endHour - startHour }, (_, h) => (
              <div key={h} className="num">
                {pad(startHour + h)}:00
              </div>
            ))}
          </div>
          {days.map((day, i) => (
            <div
              key={i}
              className="wk-col"
              data-today={sameCalendarDay(day.date, today) || undefined}
              style={{ height: gridHeight }}
            >
              {layoutTimed(day.items).map(({ item, startMin, endMin, col, cols }) => (
                <Link
                  key={`${item.type}-${item.id}`}
                  href={item.href}
                  className="wk-block"
                  data-narrow={cols > 1 || undefined}
                  title={[`${item.time}${item.endTime ? `–${item.endTime}` : ""}`, item.courseName, item.label].join(" · ")}
                  style={{
                    top: ((startMin - startHour * 60) / 60) * HOUR_PX,
                    height: ((endMin - startMin) / 60) * HOUR_PX - 4,
                    insetInlineStart: `calc(${(col / cols) * 100}% + 4px)`,
                    width: `calc(${100 / cols}% - 8px)`,
                    borderInlineStartColor: item.color ?? "var(--color-accent)",
                  }}
                >
                  <span className="num wk-time" dir="ltr">
                    {item.time}
                    {item.endTime ? `–${item.endTime}` : ""}
                  </span>
                  <span dir="auto" className="wk-name">
                    <bdi>{item.courseName}</bdi>
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="wk-list">
        {days
          .filter((day) => day.items.length > 0)
          .map((day) => (
            <div key={day.date.toISOString()} className="wk-list-day">
              <div className="wk-dayname">
                {t(lang, DAY_KEYS[day.date.getDay()])} <b className="num">{format(day.date, "d")}</b>
              </div>
              {day.items.map((it) =>
                it.time ? (
                  <Link key={`${it.type}-${it.id}`} href={it.href} className="wk-list-item">
                    <span className="num" dir="ltr">
                      {it.time}
                    </span>
                    <span dir="auto" className="clamp-3">
                      <bdi>{it.courseName}</bdi>
                    </span>
                  </Link>
                ) : (
                  <DayLine key={`${it.type}-${it.id}`} item={it} />
                ),
              )}
            </div>
          ))}
      </div>
    </section>
  );
}
