"use client";

import { useState } from "react";
import { scheduleLecturesWeekly } from "@/app/actions/lectures";
import { SubmitButton } from "@/components/SubmitButton";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";

export function ScheduleWeeklyButton({
  courseId,
  intervalWeeks,
  hasDates,
  lang,
}: {
  courseId: string;
  intervalWeeks: number;
  /** Some lecture already has a date, so applying would replace it. */
  hasDates: boolean;
  lang: Lang;
}) {
  const [open, setOpen] = useState(false);
  const biweekly = intervalWeeks === 2;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-ghost"
        style={{ gap: 7 }}
        title={t(lang, biweekly ? "scheduleBiweeklyHint" : "scheduleWeeklyHint")}
      >
        {t(lang, biweekly ? "scheduleBiweekly" : "scheduleWeekly")}
      </button>
    );
  }

  return (
    <form
      action={async (data) => {
        await scheduleLecturesWeekly(data);
        setOpen(false);
      }}
      onSubmit={(e) => {
        if (hasDates && !window.confirm(t(lang, "scheduleOverwriteConfirm"))) e.preventDefault();
      }}
      style={{ display: "flex", alignItems: "center", gap: 8 }}
    >
      <input type="hidden" name="courseId" value={courseId} />
      <input type="date" name="startDate" aria-label={t(lang, "startDate")} required className="input" style={{ minHeight: 32, fontSize: 13 }} />
      <SubmitButton className="btn btn-primary" style={{ fontSize: 12 }}>
        {t(lang, "apply")}
      </SubmitButton>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="btn btn-ghost"
        style={{ fontSize: 12 }}
      >
        {t(lang, "cancel")}
      </button>
    </form>
  );
}
