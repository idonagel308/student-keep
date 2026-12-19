import Link from "next/link";
import { formatDayMonth } from "@/lib/format";
import { toggleLecture } from "@/app/actions/lectures";
import { CheckToggle } from "@/components/CheckToggle";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";
import { groupByCalendarDay } from "@/lib/weekCalendar";

export type WeekLectureRow = {
  courseId: string;
  courseName: string;
  courseColor: string | null;
  lectureId: string;
  number: number;
  title: string | null;
  watched: boolean;
  scheduledDate: Date;
  /** Formatted effective time ("10:00–12:00"), or "" when the lecture has none. */
  timeLabel: string;
  watchedCount: number;
  totalCount: number;
};

// Indexed by Date#getDay(): Sunday first, matching the week grid.
const DAY_KEYS = ["daySun", "dayMon", "dayTue", "dayWed", "dayThu", "dayFri", "daySat"] as const;

function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Rows must already be sorted by date, then time. */
export function WeekLectures({ rows, lang, now }: { rows: WeekLectureRow[]; lang: Lang; now: Date }) {
  const days = groupByCalendarDay(rows, (r) => r.scheduledDate);

  return (
    <div className="side-days">
      {days.map((day) => {
        const isToday = sameCalendarDay(day.date, now);
        return (
          <div key={day.date.toISOString()}>
            <h3 className="side-day">
              {t(lang, DAY_KEYS[day.date.getDay()])}
              <span className="num">{formatDayMonth(day.date, lang)}</span>
              {isToday && <span className="side-today">{t(lang, "today")}</span>}
            </h3>
            {day.rows.map((l) => (
              <LectureItem key={l.lectureId} l={l} lang={lang} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function LectureItem({ l, lang }: { l: WeekLectureRow; lang: Lang }) {
  const lectureName = l.title || t(lang, "lectureNumber", l.number);
  return (
    <div className="side-row">
      <CheckToggle
        action={toggleLecture}
        id={l.lectureId}
        courseId={l.courseId}
        checked={l.watched}
        labelWhenChecked={`${t(lang, "markUnwatched")}: ${lectureName}`}
        labelWhenUnchecked={`${t(lang, "markWatched")}: ${lectureName}`}
      />
      <Link href={`/courses/${l.courseId}`} className="row-link" style={{ flex: 1, minWidth: 0 }}>
        <span className="side-name"><bdi>{lectureName}</bdi></span>
        <span className="side-sub">
          <span className="wk-dot" style={{ background: l.courseColor ?? "var(--color-accent)", borderRadius: 2, marginTop: 0 }} />
          <span className="side-sub-text clamp-3">
            <bdi>{l.courseName}</bdi>
            {l.timeLabel && (
              <>
                {" · "}
                <bdi className="num" dir="ltr">{l.timeLabel}</bdi>
              </>
            )}
          </span>
        </span>
      </Link>
    </div>
  );
}
