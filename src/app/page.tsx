import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { toggleHomework } from "@/app/actions/homework";
import { CheckToggle } from "@/components/CheckToggle";
import { formatDate, formatDayMonth, dueLabel, dueStatus } from "@/lib/format";
import { requireUser } from "@/lib/dal";
import { getLang } from "@/lib/i18n/getLang";
import { t } from "@/lib/i18n/t";
import { WeekCalendar } from "@/components/WeekCalendar";
import { WeekLectures } from "@/components/WeekLectures";
import { WeekNav } from "@/components/WeekNav";
import { GoogleNotice } from "@/components/GoogleNotice";
import { SemesterPace } from "@/components/SemesterPace";
import { termWeek } from "@/lib/weekCalendar";
import type { CourseWithChildren } from "@/lib/progress";
import { resolveWeek } from "@/lib/weekNav";
import { buildWeekView } from "@/lib/weekView";

export const dynamic = "force-dynamic";

export default async function WeekPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const lang = await getLang();
  const semesters = await prisma.semester.findMany({
    where: { userId: user.id },
    orderBy: { startDate: "desc" },
    include: {
      courses: { include: { lectures: true, homework: true } },
    },
  });

  const now = new Date();
  const nav = resolveWeek(params.week, now);
  const { weekStart, weekEnd, isCurrentWeek } = nav;
  const { semester, dueRows, lectureRows, calendarItems, overdueCount } = buildWeekView(semesters, {
    weekStart,
    weekEnd,
    isCurrentWeek,
    now,
    lectureLabel: (n) => t(lang, "lectureNumber", n),
  });

  // buildWeekView's slimmer semester type isn't enough for pace; take the full row.
  const fullSemester = semesters.find((s) => s.id === semester?.id);

  const range = `${formatDayMonth(weekStart, lang)} – ${formatDayMonth(weekEnd, lang)}`;
  const headline = isCurrentWeek
    ? dueRows.length === 0
      ? t(lang, "nothingDueThisWeek")
      : overdueCount > 0
        ? t(lang, "overdueCount", overdueCount)
        : t(lang, "dueCount", dueRows.length)
    : dueRows.length === 0
      ? t(lang, "nothingDueThatWeek")
      : t(lang, "dueCountThatWeek", dueRows.length);
  const noSemester = isCurrentWeek ? t(lang, "noSemesterInProgress") : t(lang, "noSemesterThatWeek");

  const weekOfTerm = semester ? termWeek(semester.startDate, semester.endDate, weekEnd) : null;

  return (
    <div style={{ paddingTop: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <GoogleNotice google={first(params.google)} error={first(params.error)} lang={lang} />
      <div className="week-head">
        <div style={{ minWidth: 0 }}>
          <div className="num" style={{ fontSize: 13, color: "var(--color-neutral-700)" }}>
            {semester && weekOfTerm ? (
              <>
                {t(lang, "weekOfTerm", weekOfTerm.week, weekOfTerm.total)} · <bdi>{semester.name}</bdi>
              </>
            ) : (
              noSemester
            )}
          </div>
          <h1 style={{ fontSize: "clamp(30px,5vw,40px)", margin: "2px 0 0" }}>{range}</h1>
        </div>
        <WeekNav nav={nav} lang={lang} rangeLabel={range} />
      </div>

      {fullSemester && <SemesterPace semester={fullSemester} now={now} lang={lang} />}

      <div className="week-main">
        <div className="week-col">
          <WeekCalendar
            weekStart={weekStart}
            items={calendarItems}
            lang={lang}
            title={isCurrentWeek ? t(lang, "weekAtAGlance") : t(lang, "weekAtAGlanceOther")}
            summary={headline}
          />

          {fullSemester && fullSemester.courses.length > 0 && (
            <section className="panel">
              <div className="panel-title">
                <h2>{t(lang, "coursesHeading")}</h2>
              </div>
              {fullSemester.courses.map((c) => (
                <CourseRow key={c.id} course={c} />
              ))}
            </section>
          )}
        </div>
        <div className="week-col">
          <section className="panel">
            <div className="panel-title">
              <h2>{isCurrentWeek ? t(lang, "dueThisWeek") : t(lang, "dueThatWeek")}</h2>
            </div>
            <p className="panel-note">
              {!isCurrentWeek
                ? t(lang, "dueBetween", range)
                : overdueCount > 0
                  ? t(lang, "overdueFirst")
                  : t(lang, "byEndOfWeek")}
            </p>
            {dueRows.map((r) => (
              <div key={r.homeworkId} className="side-row">
                <CheckToggle
                  action={toggleHomework}
                  id={r.homeworkId}
                  courseId={r.courseId}
                  checked={false}
                  labelWhenChecked={`${t(lang, "markNotDone")}: ${r.name}`}
                  labelWhenUnchecked={`${t(lang, "markDone")}: ${r.name}`}
                />
                <Link href={`/courses/${r.courseId}`} className="row-link" style={{ flex: 1, minWidth: 0 }}>
                  <span className="side-name clamp-3" title={r.name}><bdi>{r.name}</bdi></span>
                  <span className="side-sub">
                    <span className="wk-dot" style={{ background: r.courseColor ?? "var(--color-accent)", borderRadius: "50%", marginTop: 0 }} />
                    <span className="side-sub-text clamp-3"><bdi>{r.courseName}</bdi></span>
                  </span>
                </Link>
                <span className="chip num" data-status={dueStatus(r.dueDate)}>
                  {dueLabel(r.dueDate, lang)}
                </span>
              </div>
            ))}
            {dueRows.length === 0 && (
              <p className="panel-note">{isCurrentWeek ? t(lang, "emptyDue") : t(lang, "nothingDueThatWeek")}</p>
            )}
          </section>

          <section className="panel">
            <div className="panel-title">
              <h2>{isCurrentWeek ? t(lang, "lecturesThisWeek") : t(lang, "lecturesThatWeek")}</h2>
            </div>
            <WeekLectures rows={lectureRows} lang={lang} now={now} />
            {lectureRows.length === 0 && (
              <p className="panel-note">
                {!semester
                  ? noSemester
                  : isCurrentWeek
                    ? t(lang, "emptyLectures")
                    : t(lang, "emptyLecturesThatWeek")}
              </p>
            )}
          </section>

        </div>
      </div>
    </div>
  );
}

const SEGMENT_LIMIT = 16;

/** A course with one square per lecture (a plain bar past 16) and its counts. */
function CourseRow({ course }: { course: CourseWithChildren }) {
  const total = course.lectures.length;
  const watched = course.lectures.filter((l) => l.watched).length;
  const hwDone = course.homework.filter((h) => h.completed).length;
  const color = course.color ?? "var(--color-accent)";
  return (
    <Link href={`/courses/${course.id}`} className="row-link course-row">
      <span className="course-name clamp-3" dir="auto" title={course.name}>
        <bdi>{course.name}</bdi>
      </span>
      <span className="course-squares" aria-hidden="true">
        {total <= SEGMENT_LIMIT ? (
          Array.from({ length: total }, (_, i) => (
            <span key={i} style={i < watched ? { background: color } : { border: "1.5px solid var(--color-divider)" }} />
          ))
        ) : (
          <span className="course-bar">
            <span style={{ width: `${(watched / total) * 100}%`, background: color }} />
          </span>
        )}
      </span>
      <span className="num course-count">
        <bdi dir="ltr">
          {watched}/{total} · {hwDone}/{course.homework.length}
        </bdi>
      </span>
    </Link>
  );
}
