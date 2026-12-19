"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { assertOwnsSemester, requireUser } from "@/lib/dal";
import { getValidAccessToken } from "@/lib/google/auth";
import { collectFileUrls, deleteFiles, deleteGoogleItems } from "@/lib/cleanup";
import { parseSemesterDates } from "@/lib/semesterDates";
import { MAX_NAME_LENGTH, MAX_SEMESTERS_PER_USER } from "@/lib/inputLimits";
import type { ActionState } from "@/components/ActionForm";

export async function createSemester(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const startDateRaw = String(formData.get("startDate") ?? "");
  const endDateRaw = String(formData.get("endDate") ?? "");

  if (!name || !startDateRaw || !endDateRaw) {
    return { error: "Name, start date and end date are required." };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` };
  }

  let startDate: Date, endDate: Date;
  try {
    ({ startDate, endDate } = parseSemesterDates(startDateRaw, endDateRaw));
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid date." };
  }

  if ((await prisma.semester.count({ where: { userId: user.id } })) >= MAX_SEMESTERS_PER_USER) {
    return { error: `You can have at most ${MAX_SEMESTERS_PER_USER} semesters.` };
  }

  await prisma.semester.create({
    data: {
      userId: user.id,
      name,
      startDate,
      endDate,
    },
  });

  revalidatePath("/");
  revalidatePath("/semesters");
}

export async function updateSemester(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const startDateRaw = String(formData.get("startDate") ?? "");
  const endDateRaw = String(formData.get("endDate") ?? "");

  if (!id || !name || !startDateRaw || !endDateRaw) {
    return { error: "All fields are required." };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` };
  }

  let startDate: Date, endDate: Date;
  try {
    ({ startDate, endDate } = parseSemesterDates(startDateRaw, endDateRaw));
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid date." };
  }

  await assertOwnsSemester(id);

  await prisma.semester.update({
    where: { id },
    data: {
      name,
      startDate,
      endDate,
    },
  });

  revalidatePath("/");
  revalidatePath("/semesters");
  revalidatePath(`/semesters/${id}`);
}

export async function deleteSemester(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("Missing semester id.");

  const user = await requireUser();
  await assertOwnsSemester(id);

  // Calendar events/tasks and uploaded PDFs live outside the database, so
  // the cascading row delete below would orphan them. Both cleanups are
  // best-effort: a Google or storage hiccup must not block the delete.
  if (user.googleRefreshToken) {
    try {
      const accessToken = await getValidAccessToken(user);
      if (accessToken) await deleteGoogleItems({ semesterId: id }, accessToken);
    } catch (err) {
      console.error("[google] semester delete cleanup failed:", err);
    }
  }

  const fileUrls = await collectFileUrls({ semesterId: id });
  await prisma.semester.delete({ where: { id } });
  await deleteFiles(fileUrls);

  revalidatePath("/");
  revalidatePath("/semesters");
  redirect("/");
}
