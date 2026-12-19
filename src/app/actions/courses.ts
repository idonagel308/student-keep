"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { assertOwnsCourse, assertOwnsSemester, requireUser } from "@/lib/dal";
import { weeklyDate, parseDayOfWeek, parseLectureInterval } from "@/lib/courseScheduling";
import { parseTimeRange, type TimeRange } from "@/lib/lectureTime";
import { getValidAccessToken } from "@/lib/google/auth";
import { backfillLectures } from "@/lib/google/backfill";
import { recordLectureSync, recordExamSync, clearExamSync } from "@/lib/google/syncState";
import {
  deleteCalendarEvent,
  createExamEvent,
  updateExamEvent,
  updateCalendarEvent,
} from "@/lib/google/calendar";
import { deleteTask } from "@/lib/google/tasks";
import { collectFileUrls, deleteFiles } from "@/lib/cleanup";
import {
  MAX_COURSES_PER_USER,
  MAX_NAME_LENGTH,
  assertReasonableDate,
  checkLength,
  parseColor,
  parseCreditValue,
} from "@/lib/inputLimits";
import type { ActionState } from "@/components/ActionForm";

// A real course won't have more lectures than this; the cap exists so a
// bogus value can't allocate an unbounded array (Array.from({length: n}))
// or write an unbounded number of rows in one request.
const MAX_LECTURES = 500;

function parseExamScore(raw: string): number | null {
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    throw new Error("Grade must be a number between 0 and 100.");
  }
  return n;
}

function parseExamDate(raw: string): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new Error("Exam date is not valid.");
  }
  return assertReasonableDate(d, "Exam date");
}

type GoogleUser = {
  id: string;
  googleRefreshToken: string | null;
  googleAccessToken: string | null;
  googleAccessTokenExpiry: Date | null;
  syncLecturesToCalendar: boolean;
};

/**
 * Every calendar/task call here is deliberately swallowed on failure —
 * sync is a nice-to-have layered on top of the actual feature (tracking
 * courses/lectures). The core save must succeed regardless of whether
 * Google's API is reachable, the token is stale, or access was revoked.
 */
async function syncNewLecturesIfEnabled(user: GoogleUser) {
  if (!user.googleRefreshToken || !user.syncLecturesToCalendar) return;
  try {
    const accessToken = await getValidAccessToken(user);
    if (accessToken) await backfillLectures(user.id, accessToken);
  } catch (err) {
    console.error("[google] lecture sync failed:", err);
  }
}

export async function createCourse(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const semesterId = String(formData.get("semesterId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const courseNumber = String(formData.get("courseNumber") ?? "").trim() || null;
  const totalLectures = Number(formData.get("totalLectures") ?? 0);
  const creditsRaw = String(formData.get("credits") ?? "").trim();
  const colorRaw = String(formData.get("color") ?? "");
  const dayOfWeekRaw = String(formData.get("dayOfWeek") ?? "").trim();
  const lectureStartTimeRaw = String(formData.get("lectureStartTime") ?? "");
  const lectureEndTimeRaw = String(formData.get("lectureEndTime") ?? "");
  const lectureIntervalRaw = String(formData.get("lectureIntervalWeeks") ?? "");

  if (!semesterId || !name) {
    return { error: "Course name is required." };
  }
  if (!Number.isFinite(totalLectures) || totalLectures < 0 || totalLectures > MAX_LECTURES) {
    return { error: `Total lectures must be between 0 and ${MAX_LECTURES}.` };
  }

  let credits: number | null;
  let color: string | null;
  let dayOfWeek: number | null;
  let lectureTime: TimeRange;
  let lectureIntervalWeeks: 1 | 2;
  try {
    credits = parseCreditValue(creditsRaw, "Credits");
    color = parseColor(colorRaw);
    checkLength(name, MAX_NAME_LENGTH, "Course name");
    checkLength(courseNumber, 50, "Course number");
    dayOfWeek = parseDayOfWeek(dayOfWeekRaw);
    lectureTime = parseTimeRange(lectureStartTimeRaw, lectureEndTimeRaw);
    lectureIntervalWeeks = parseLectureInterval(lectureIntervalRaw);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid input." };
  }

  const user = await requireUser();
  const semester = await assertOwnsSemester(semesterId);
  if ((await prisma.course.count({ where: { semester: { userId: user.id } } })) >= MAX_COURSES_PER_USER) {
    return { error: `You can have at most ${MAX_COURSES_PER_USER} courses.` };
  }

  await prisma.course.create({
    data: {
      semesterId,
      name,
      courseNumber,
      totalLectures: Math.floor(totalLectures),
      credits,
      color,
      dayOfWeek,
      lectureStartTime: lectureTime.startTime,
      lectureEndTime: lectureTime.endTime,
      lectureIntervalWeeks,
      lectures: {
        create: Array.from({ length: Math.floor(totalLectures) }, (_, i) => ({
          number: i + 1,
          scheduledDate: weeklyDate(semester.startDate, i, dayOfWeek, lectureIntervalWeeks),
        })),
      },
    },
  });

  await syncNewLecturesIfEnabled(user);

  revalidatePath("/");
  revalidatePath("/semesters");
  revalidatePath(`/semesters/${semesterId}`);
}

export async function updateCourse(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const courseNumber = String(formData.get("courseNumber") ?? "").trim() || null;
  const totalLectures = Number(formData.get("totalLectures") ?? 0);
  const creditsRaw = String(formData.get("credits") ?? "").trim();
  const colorRaw = String(formData.get("color") ?? "");
  const dayOfWeekRaw = String(formData.get("dayOfWeek") ?? "").trim();
  const lectureStartTimeRaw = String(formData.get("lectureStartTime") ?? "");
  const lectureEndTimeRaw = String(formData.get("lectureEndTime") ?? "");
  const lectureIntervalRaw = String(formData.get("lectureIntervalWeeks") ?? "");

  if (!id || !name) return { error: "Course name is required." };
  if (!Number.isFinite(totalLectures) || totalLectures < 0 || totalLectures > MAX_LECTURES) {
    return { error: `Total lectures must be between 0 and ${MAX_LECTURES}.` };
  }

  let credits: number | null;
  let color: string | null;
  let dayOfWeek: number | null;
  let lectureTime: TimeRange;
  let lectureIntervalWeeks: 1 | 2;
  try {
    credits = parseCreditValue(creditsRaw, "Credits");
    color = parseColor(colorRaw);
    checkLength(name, MAX_NAME_LENGTH, "Course name");
    checkLength(courseNumber, 50, "Course number");
    dayOfWeek = parseDayOfWeek(dayOfWeekRaw);
    lectureTime = parseTimeRange(lectureStartTimeRaw, lectureEndTimeRaw);
    lectureIntervalWeeks = parseLectureInterval(lectureIntervalRaw);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid input." };
  }

  const user = await requireUser();
  const existingCourse = await assertOwnsCourse(id);

  const target = Math.floor(totalLectures);

  const existing = await prisma.lecture.findMany({
    where: { courseId: id },
    orderBy: { number: "asc" },
  });
  const currentCount = existing.length;

  if (target > currentCount) {
    // Continue the weekly cadence from the last existing lecture's date
    // (rather than re-basing from the semester start), so extending a
    // course doesn't reshuffle dates that may already be hand-edited. Only
    // when there's no existing lecture to anchor to does the day-of-week
    // picker come into play — from there, +7 days each time preserves
    // whatever weekday was already set.
    const last = existing[existing.length - 1];
    const anchor = last?.scheduledDate ?? (await assertOwnsSemester(existingCourse.semesterId)).startDate;
    const anchorWeekOffset = last?.scheduledDate ? 1 : 0;
    const anchorDayOfWeek = last?.scheduledDate ? null : dayOfWeek;

    await prisma.lecture.createMany({
      data: Array.from({ length: target - currentCount }, (_, i) => ({
        courseId: id,
        number: currentCount + i + 1,
        scheduledDate: weeklyDate(anchor, i + anchorWeekOffset, anchorDayOfWeek, lectureIntervalWeeks),
      })),
    });

    await syncNewLecturesIfEnabled(user);
  } else if (target < currentCount) {
    // Remove the highest-numbered lectures beyond the new total.
    const toRemove = existing.slice(target);

    if (user.googleRefreshToken && user.syncLecturesToCalendar) {
      try {
        const accessToken = await getValidAccessToken(user);
        if (accessToken) {
          for (const lecture of toRemove) {
            if (lecture.googleEventId) await deleteCalendarEvent(accessToken, lecture.googleEventId);
          }
        }
      } catch (err) {
        console.error("[google] lecture event cleanup failed:", err);
      }
    }

    const summaryUrls = toRemove.flatMap((l) => (l.summaryFileUrl ? [l.summaryFileUrl] : []));
    await prisma.lecture.deleteMany({ where: { id: { in: toRemove.map((l) => l.id) } } });
    await deleteFiles(summaryUrls);
  }

  await prisma.course.update({
    where: { id },
    data: {
      name,
      courseNumber,
      totalLectures: target,
      credits,
      color,
      dayOfWeek,
      lectureStartTime: lectureTime.startTime,
      lectureEndTime: lectureTime.endTime,
      lectureIntervalWeeks,
    },
  });

  // The course's time is the default for every lecture without its own
  // override, so already-synced events for those lectures need the new
  // time too. Lectures with an override keep theirs.
  const timeChanged =
    existingCourse.lectureStartTime !== lectureTime.startTime ||
    existingCourse.lectureEndTime !== lectureTime.endTime;
  if (timeChanged && user.googleRefreshToken && user.syncLecturesToCalendar) {
    try {
      const accessToken = await getValidAccessToken(user);
      if (accessToken) {
        const synced = await prisma.lecture.findMany({
          where: {
            courseId: id,
            googleEventId: { not: null },
            scheduledDate: { not: null },
            startTime: null,
          },
        });
        for (const lecture of synced) {
          const input = {
            courseName: name,
            number: lecture.number,
            title: lecture.title,
            scheduledDate: lecture.scheduledDate!,
            ...lectureTime,
          };
          const eventId = await updateCalendarEvent(accessToken, lecture.googleEventId!, input);
          await recordLectureSync(lecture.id, eventId, input);
        }
      }
    } catch (err) {
      console.error("[google] lecture time sync failed:", err);
    }
  }

  revalidatePath("/");
  revalidatePath("/semesters");
  revalidatePath(`/semesters/${existingCourse.semesterId}`);
  revalidatePath(`/courses/${id}`);
}

/** Sets or clears a course's final grade. Separate from updateCourse so
 * editing the course's other details never accidentally wipes the grade. */
export async function setCourseGrade(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const gradeMode = String(formData.get("gradeMode") ?? "score");
  const examScoreRaw = String(formData.get("examScore") ?? "").trim();
  const examDateRaw = String(formData.get("examDate") ?? "").trim();
  if (!id) return { error: "Missing course id." };

  const passGrade = gradeMode === "pass";

  let examScore: number | null;
  let examDate: Date | null;
  try {
    examScore = passGrade ? null : parseExamScore(examScoreRaw);
    examDate = parseExamDate(examDateRaw);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid input." };
  }

  const user = await requireUser();
  const course = await assertOwnsCourse(id);

  await prisma.course.update({ where: { id }, data: { examScore, passGrade, examDate } });

  // Same three-case shape as lecture/homework date sync: date newly set ->
  // create, still set -> update the existing event, cleared -> delete it.
  if (user.googleRefreshToken && user.syncExamsToCalendar) {
    try {
      const accessToken = await getValidAccessToken(user);
      if (accessToken) {
        if (examDate) {
          const input = { courseName: course.name, examDate };
          const eventId = course.googleExamEventId
            ? await updateExamEvent(accessToken, course.googleExamEventId, input)
            : await createExamEvent(accessToken, input);
          await recordExamSync(id, eventId, input);
        } else if (course.googleExamEventId) {
          await deleteCalendarEvent(accessToken, course.googleExamEventId);
          await clearExamSync(id);
        }
      }
    } catch (err) {
      console.error("[google] exam date sync failed:", err);
    }
  }

  revalidatePath("/");
  revalidatePath("/semesters");
  revalidatePath(`/semesters/${course.semesterId}`);
  revalidatePath(`/courses/${id}`);
  revalidatePath("/degree");
}

export async function deleteCourse(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("Missing course id.");

  const user = await requireUser();
  const courseToDelete = await assertOwnsCourse(id);
  const semesterId = courseToDelete.semesterId;

  if (
    user.googleRefreshToken &&
    (user.syncLecturesToCalendar || user.syncHomeworkToTasks || user.syncExamsToCalendar)
  ) {
    try {
      const accessToken = await getValidAccessToken(user);
      if (accessToken) {
        const [lectures, homework] = await Promise.all([
          prisma.lecture.findMany({ where: { courseId: id, googleEventId: { not: null } } }),
          prisma.homework.findMany({ where: { courseId: id, googleTaskId: { not: null } } }),
        ]);
        for (const lecture of lectures) {
          if (lecture.googleEventId) await deleteCalendarEvent(accessToken, lecture.googleEventId);
        }
        for (const item of homework) {
          if (item.googleTaskId) await deleteTask(accessToken, item.googleTaskId);
        }
        if (courseToDelete.googleExamEventId) {
          await deleteCalendarEvent(accessToken, courseToDelete.googleExamEventId);
        }
      }
    } catch (err) {
      console.error("[google] course delete cleanup failed:", err);
    }
  }

  const fileUrls = await collectFileUrls({ courseId: id });
  await prisma.course.delete({ where: { id } });
  await deleteFiles(fileUrls);

  revalidatePath("/");
  revalidatePath("/semesters");
  revalidatePath(`/semesters/${semesterId}`);
  redirect(`/semesters/${semesterId}`);
}
