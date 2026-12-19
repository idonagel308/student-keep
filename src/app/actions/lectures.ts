"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { uploadPdf, deleteBlob } from "@/lib/blob";
import { MAX_NAME_LENGTH, assertReasonableDate, checkLength } from "@/lib/inputLimits";
import { assertOwnsLecture, assertOwnsCourse, requireUser } from "@/lib/dal";
import { getValidAccessToken } from "@/lib/google/auth";
import { recordLectureSync, clearLectureSync } from "@/lib/google/syncState";
import { createCalendarEvent, updateCalendarEvent, deleteCalendarEvent } from "@/lib/google/calendar";
import { parseTimeRange, resolveLectureTime, type TimeRange } from "@/lib/lectureTime";
import { shiftForCancel, shiftForMakeup } from "@/lib/courseScheduling";
import type { ActionState } from "@/components/ActionForm";

function parseDate(raw: string): Date | null {
  if (!raw) return null;
  const d = new Date(`${raw}T12:00:00`);
  if (Number.isNaN(d.getTime())) throw new Error("Invalid date.");
  return assertReasonableDate(d, "Date");
}

export async function toggleLecture(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("Missing lecture id.");

  const lecture = await assertOwnsLecture(id);

  await prisma.lecture.update({
    where: { id },
    data: { watched: !lecture.watched },
  });

  // Use the courseId from the ownership-checked record, not the form's —
  // the form value is client-supplied and only feeds a cache-revalidation
  // path here, but trusting it on principle invites copy-paste mistakes
  // where it later gets used for something that matters.
  revalidatePath(`/courses/${lecture.courseId}`);
  revalidatePath("/");
}

export async function updateLecture(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim() || null;
  const dateRaw = String(formData.get("scheduledDate") ?? "").trim();
  const startTimeRaw = String(formData.get("startTime") ?? "");
  const endTimeRaw = String(formData.get("endTime") ?? "");
  if (!id) return { error: "Missing lecture id." };

  let scheduledDate: Date | null;
  let ownTime: TimeRange;
  try {
    scheduledDate = parseDate(dateRaw);
    ownTime = parseTimeRange(startTimeRaw, endTimeRaw);
    checkLength(title, MAX_NAME_LENGTH, "Title");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid date." };
  }

  const lecture = await assertOwnsLecture(id);
  const user = await requireUser();

  await prisma.lecture.update({
    where: { id },
    data: { title, scheduledDate, startTime: ownTime.startTime, endTime: ownTime.endTime },
  });

  // Three cases, same shape as homework's due-date sync: date newly set ->
  // create, date still set -> update the existing event, date cleared ->
  // delete it. Swallowed on failure — sync is layered on top of the save,
  // never blocks it.
  if (user.googleRefreshToken && user.syncLecturesToCalendar) {
    try {
      const accessToken = await getValidAccessToken(user);
      if (accessToken) {
        if (scheduledDate) {
          const course = await prisma.course.findUniqueOrThrow({ where: { id: lecture.courseId } });
          const time = resolveLectureTime(ownTime, {
            startTime: course.lectureStartTime,
            endTime: course.lectureEndTime,
          });
          const input = { courseName: course.name, number: lecture.number, title, scheduledDate, ...time };
          const eventId = lecture.googleEventId
            ? await updateCalendarEvent(accessToken, lecture.googleEventId, input)
            : await createCalendarEvent(accessToken, input);
          await recordLectureSync(id, eventId, input);
        } else if (lecture.googleEventId) {
          await deleteCalendarEvent(accessToken, lecture.googleEventId);
          await clearLectureSync(id);
        }
      }
    } catch (err) {
      console.error("[google] lecture sync failed:", err);
    }
  }

  revalidatePath(`/courses/${lecture.courseId}`);
  revalidatePath("/");
}

/**
 * Resets every lecture in a course to a clean weekly cadence starting from
 * `startDate` — a manual "un-stick" for when hand-edited dates drift, not
 * the primary scheduling mechanism (that happens automatically on course
 * create/extend in courses.ts).
 */
export async function scheduleLecturesWeekly(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const startDateRaw = String(formData.get("startDate") ?? "");
  if (!courseId || !startDateRaw) throw new Error("Missing course id or start date.");

  const start = new Date(`${startDateRaw}T12:00:00`);
  if (Number.isNaN(start.getTime())) throw new Error("Invalid date.");
  assertReasonableDate(start, "Start date");

  const user = await requireUser();
  const course = await assertOwnsCourse(courseId);

  const lectures = await prisma.lecture.findMany({
    where: { courseId },
    orderBy: { number: "asc" },
  });

  const dates = lectures.map((_, i) => {
    const d = new Date(start);
    // Respect the course's own spacing, so re-dating a every-two-weeks
    // course doesn't quietly turn it into a weekly one.
    d.setUTCDate(d.getUTCDate() + i * 7 * course.lectureIntervalWeeks);
    return d;
  });

  await prisma.$transaction(
    lectures.map((l, i) => prisma.lecture.update({ where: { id: l.id }, data: { scheduledDate: dates[i] } }))
  );

  await syncLectureDates(user, course, lectures, dates);

  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/");
}

type SyncUser = Awaited<ReturnType<typeof requireUser>>;
type SyncCourse = { name: string; lectureStartTime: string | null; lectureEndTime: string | null };
type SyncLecture = {
  id: string;
  number: number;
  title: string | null;
  startTime: string | null;
  endTime: string | null;
  googleEventId: string | null;
};

/**
 * Pushes new lecture dates to Google Calendar. Best-effort: sync is layered
 * on top of the save and never blocks it.
 */
async function syncLectureDates(user: SyncUser, course: SyncCourse, lectures: SyncLecture[], dates: Date[]) {
  if (!user.googleRefreshToken || !user.syncLecturesToCalendar || lectures.length === 0) return;
  try {
    const accessToken = await getValidAccessToken(user);
    if (!accessToken) return;
    for (let i = 0; i < lectures.length; i++) {
      const l = lectures[i];
      const time = resolveLectureTime(
        { startTime: l.startTime, endTime: l.endTime },
        { startTime: course.lectureStartTime, endTime: course.lectureEndTime }
      );
      const input = { courseName: course.name, number: l.number, title: l.title, scheduledDate: dates[i], ...time };
      const eventId = l.googleEventId
        ? await updateCalendarEvent(accessToken, l.googleEventId, input)
        : await createCalendarEvent(accessToken, input);
      await recordLectureSync(l.id, eventId, input);
    }
  } catch (err) {
    console.error("[google] lecture date sync failed:", err);
  }
}

/** The course's dated lectures in lecture-number order. */
async function datedLectures(courseId: string) {
  const all = await prisma.lecture.findMany({ where: { courseId }, orderBy: { number: "asc" } });
  return all.filter((l): l is typeof l & { scheduledDate: Date } => l.scheduledDate !== null);
}

/** Writes the changed dates and returns the lectures/dates that changed. */
async function saveChangedDates(
  lectures: Array<SyncLecture & { scheduledDate: Date }>,
  dates: Date[],
  extra: Array<ReturnType<typeof prisma.course.update>>
) {
  const changed = lectures
    .map((l, i) => ({ l, d: dates[i] }))
    .filter(({ l, d }) => l.scheduledDate.getTime() !== d.getTime());
  await prisma.$transaction([
    ...changed.map(({ l, d }) => prisma.lecture.update({ where: { id: l.id }, data: { scheduledDate: d } })),
    ...extra,
  ]);
  return { lectures: changed.map((c) => c.l), dates: changed.map((c) => c.d) };
}

/**
 * The class for this lecture was cancelled: it and every later lecture move
 * one class slot later, and the course remembers a class to make up.
 */
export async function cancelLecture(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("Missing lecture id.");

  const lecture = await assertOwnsLecture(id);
  if (!lecture.scheduledDate) throw new Error("This lecture has no date.");
  const user = await requireUser();
  const course = await assertOwnsCourse(lecture.courseId);

  const lectures = await datedLectures(course.id);
  const from = lectures.findIndex((l) => l.id === id);
  const dates = shiftForCancel(lectures.map((l) => l.scheduledDate), from, course.lectureIntervalWeeks);
  const changed = await saveChangedDates(lectures, dates, [
    prisma.course.update({ where: { id: course.id }, data: { missedLectures: { increment: 1 } } }),
  ]);
  await syncLectureDates(user, course, changed.lectures, changed.dates);

  revalidatePath(`/courses/${course.id}`);
  revalidatePath("/");
}

/**
 * Puts a make-up class on any date: the first lecture after that date moves
 * onto it and the later ones move back one class slot.
 */
export async function rescheduleMissedLecture(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const courseId = String(formData.get("courseId") ?? "");
  let makeup: Date | null;
  let ownTime: TimeRange;
  try {
    makeup = parseDate(String(formData.get("date") ?? "").trim());
    ownTime = parseTimeRange(String(formData.get("startTime") ?? ""), String(formData.get("endTime") ?? ""));
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid date." };
  }
  if (!courseId || !makeup) return { error: "Choose the make-up date." };

  const user = await requireUser();
  const course = await assertOwnsCourse(courseId);
  if (course.missedLectures < 1) return { error: "There is no cancelled class to reschedule." };

  const lectures = await datedLectures(courseId);
  const shifted = shiftForMakeup(lectures.map((l) => l.scheduledDate), makeup);
  if (!shifted) return { error: "Pick a date before the course's last lecture." };

  const moved = lectures[shifted.index];
  const changed = await saveChangedDates(lectures, shifted.dates, [
    prisma.course.update({ where: { id: courseId }, data: { missedLectures: { decrement: 1 } } }),
  ]);
  if (ownTime.startTime || ownTime.endTime) {
    await prisma.lecture.update({ where: { id: moved.id }, data: ownTime });
    moved.startTime = ownTime.startTime;
    moved.endTime = ownTime.endTime;
  }
  await syncLectureDates(user, course, changed.lectures, changed.dates);

  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/");
}

/** The cancelled class won't be made up: forget it without moving anything. */
export async function dismissMissedLecture(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  await assertOwnsCourse(courseId);
  await prisma.course.updateMany({
    where: { id: courseId, missedLectures: { gt: 0 } },
    data: { missedLectures: { decrement: 1 } },
  });
  revalidatePath(`/courses/${courseId}`);
}

export async function uploadLectureSummary(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const file = formData.get("file");
  if (!id) throw new Error("Missing lecture id.");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Please choose a PDF file." };
  }

  const existing = await assertOwnsLecture(id);

  let uploaded;
  try {
    uploaded = await uploadPdf(file, `lectures/${id}`);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Upload failed." };
  }

  await prisma.lecture.update({
    where: { id },
    data: { summaryFileUrl: uploaded.url, summaryFileName: uploaded.name },
  });
  // Only after the row points at the new file: a failed update must not
  // leave it pointing at a deleted one.
  await deleteBlob(existing.summaryFileUrl);

  revalidatePath(`/courses/${existing.courseId}`);
}

export async function removeLectureSummary(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("Missing lecture id.");

  const existing = await assertOwnsLecture(id);
  await deleteBlob(existing.summaryFileUrl);

  await prisma.lecture.update({
    where: { id },
    data: { summaryFileUrl: null, summaryFileName: null },
  });

  revalidatePath(`/courses/${existing.courseId}`);
}
