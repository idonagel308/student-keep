import { semesterPace, semesterProgress, type CourseWithChildren } from "@/lib/progress";
import { t } from "@/lib/i18n/t";
import { formatDate } from "@/lib/format";
import { termWeek } from "@/lib/weekCalendar";
import type { Lang } from "@/lib/i18n/dictionary";

/**
 * The semester pace bar, shared by the semester page and the "this week"
 * page. Renders nothing unless the semester is in progress and has items.
 */
export function SemesterPace({
  semester,
  now,
  lang,
}: {
  semester: { startDate: Date; endDate: Date; courses: CourseWithChildren[] };
  now: Date;
  lang: Lang;
}) {
  const isActive = semester.startDate <= now && semester.endDate >= now;
  const sp = semesterProgress(semester.courses);
  const pace = semesterPace(semester.courses, now);
  if (!isActive || pace.totalItems === 0) return null;

  const behind = pace.overdueLectures + pace.overdueHomework > 0;
  const elapsed =
    semester.endDate > semester.startDate
      ? Math.max(
          0,
          Math.min(1, (now.getTime() - semester.startDate.getTime()) / (semester.endDate.getTime() - semester.startDate.getTime()))
        )
      : 0;
  const paceNote = behind
    ? t(lang, "catchUp", pace.overdueLectures, pace.overdueHomework)
    : pace.ahead > 0
      ? t(lang, "aheadBy", pace.ahead)
      : t(lang, "onTrack");

  const { week, total } = termWeek(semester.startDate, semester.endDate, now);
  const donePct = (pace.doneItems / pace.totalItems) * 100;
  const duePct = (pace.due / pace.totalItems) * 100;

  return (
    <section className="panel" aria-label={t(lang, "pace")}>
      <div className="pace-top">
        <div>
          <div className="pace-label">{t(lang, "pace")}</div>
          <div className="pace-headline" data-behind={behind || undefined}>
            {paceNote}
          </div>
        </div>
        <div className="num pace-meta">
          {t(lang, "lectureCount", sp.watched, sp.totalLectures)} · {t(lang, "homeworkCount", sp.doneHw, sp.totalHw)}
          <br />
          {t(lang, "semesterElapsed", Math.round(elapsed * 100))}
        </div>
      </div>
      {/* The bar repeats the headline in a picture: black is done, the amber
          stretch is the gap to the marker, the marker is where you should be. */}
      <div className="pace-bar" aria-hidden="true">
        <div className="num pace-marker-label" data-end={duePct > 75 || undefined} style={duePct > 75 ? undefined : { insetInlineStart: `${duePct}%` }}>
          {t(lang, "expectedBy", pace.due)}
        </div>
        <div className="pace-track">
          <div className="pace-done" style={{ "--done": donePct / 100 } as React.CSSProperties} />
          {behind && <div className="pace-gap" style={{ insetInlineStart: `${donePct}%`, width: `${duePct - donePct}%` }} />}
        </div>
        <div className="pace-marker" style={{ insetInlineStart: `${duePct}%` }} />
        {total <= 26 && (
          <div className="pace-weeks num">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} data-now={i + 1 === week || undefined}>
                {i + 1}
              </span>
            ))}
          </div>
        )}
        <div className="num pace-dates">
          <span>{formatDate(semester.startDate, lang)}</span>
          <span>{formatDate(semester.endDate, lang)}</span>
        </div>
      </div>
    </section>
  );
}
