"use client";

import { useId } from "react";
import { Modal } from "@/components/Modal";
import { ActionForm, type ActionState } from "@/components/ActionForm";
import { inputClass, labelClass, btnPrimary, btnSecondary } from "@/components/ui";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";

type CourseValues = {
  id: string;
  name: string;
  courseNumber: string | null;
  totalLectures: number;
  credits: number | null;
  color: string | null;
  dayOfWeek: number | null;
  lectureStartTime: string | null;
  lectureEndTime: string | null;
  lectureIntervalWeeks: number;
};

const COLORS = [
  ["#6366f1", "colorIndigo"],
  ["#ef4444", "colorRed"],
  ["#f59e0b", "colorAmber"],
  ["#10b981", "colorGreen"],
  ["#3b82f6", "colorBlue"],
  ["#ec4899", "colorPink"],
  ["#8b5cf6", "colorViolet"],
] as const;

const DAY_OF_WEEK_KEYS = [
  "daySun",
  "dayMon",
  "dayTue",
  "dayWed",
  "dayThu",
  "dayFri",
  "daySat",
] as const;

export function CourseForm({
  action,
  semesterId,
  initial,
  triggerLabel,
  triggerClassName,
  triggerAriaLabel,
  title,
  footer,
  lang,
}: {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  semesterId: string;
  initial?: CourseValues;
  triggerLabel: React.ReactNode;
  triggerClassName?: string;
  triggerAriaLabel?: string;
  title: string;
  /** Extra actions under the form (their own forms, so not nested in it). */
  footer?: React.ReactNode;
  lang: Lang;
}) {
  const id = useId();
  return (
    <Modal
      closeLabel={t(lang, "close")}
      title={title}
      trigger={(open) => (
        <button
          type="button"
          onClick={open}
          className={triggerClassName ?? btnPrimary}
          aria-label={triggerAriaLabel}
        >
          {triggerLabel}
        </button>
      )}
    >
      {(close) => (
        <>
          <ActionForm action={action} onSuccess={close}>
            {(pending) => (
              <div className="space-y-4">
                <input type="hidden" name="semesterId" value={semesterId} />
                {initial && <input type="hidden" name="id" value={initial.id} />}
                <div className="grid grid-cols-3 gap-3">
                  <div className="field" style={{ gridColumn: "span 2" }}>
                    <label className={labelClass} htmlFor={`${id}-courseName`}>{t(lang, "courseName")}</label>
                    <input id={`${id}-courseName`}
                      name="name"
                      required
                      defaultValue={initial?.name}
                      placeholder={t(lang, "phCourseName")}
                      className={inputClass}
                    />
                  </div>
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-courseNumberOptional`}>{t(lang, "courseNumberOptional")}</label>
                    <input id={`${id}-courseNumberOptional`}
                      name="courseNumber"
                      defaultValue={initial?.courseNumber ?? ""}
                      placeholder={t(lang, "phCourseNumber")}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-totalLectures`}>{t(lang, "totalLectures")}</label>
                    <input id={`${id}-totalLectures`}
                      type="number"
                      name="totalLectures"
                      min={0}
                      required
                      defaultValue={initial?.totalLectures ?? 12}
                      className={inputClass}
                    />
                  </div>
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-creditsOptional`}>{t(lang, "creditsOptional")}</label>
                    <input id={`${id}-creditsOptional`}
                      type="number"
                      step="0.5"
                      name="credits"
                      min={0}
                      defaultValue={initial?.credits ?? ""}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="field">
                  <label className={labelClass} htmlFor={`${id}-dayOfWeekOptional`}>{t(lang, "dayOfWeekOptional")}</label>
                  <select id={`${id}-dayOfWeekOptional`}
                    name="dayOfWeek"
                    defaultValue={initial?.dayOfWeek ?? ""}
                    className={inputClass}
                  >
                    <option value="">{t(lang, "none")}</option>
                    {DAY_OF_WEEK_KEYS.map((key, i) => (
                      <option key={key} value={i}>
                        {t(lang, key)}
                      </option>
                    ))}
                  </select>
                  <p style={{ fontSize: 11, color: "var(--color-neutral-600)", margin: "5px 0 0" }}>
                    {t(lang, "dayOfWeekHint")}
                  </p>
                </div>
                <div className="field">
                  <label className={labelClass} htmlFor={`${id}-lectureIntervalLabel`}>{t(lang, "lectureIntervalLabel")}</label>
                  <select id={`${id}-lectureIntervalLabel`}
                    name="lectureIntervalWeeks"
                    defaultValue={initial?.lectureIntervalWeeks ?? 1}
                    className={inputClass}
                  >
                    <option value={1}>{t(lang, "intervalEveryWeek")}</option>
                    <option value={2}>{t(lang, "intervalEveryTwoWeeks")}</option>
                  </select>
                  <p style={{ fontSize: 11, color: "var(--color-neutral-600)", margin: "5px 0 0" }}>
                    {t(lang, "lectureIntervalHint")}
                  </p>
                </div>
                <div className="field">
                  <span className={labelClass} id={`${id}-lectureTimeLabel`}>{t(lang, "lectureTimeLabel")}</span>
                  <div role="group" aria-labelledby={`${id}-lectureTimeLabel`} className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1 text-xs">
                      {t(lang, "startTimeLabel")}
                      <input
                        type="time"
                        name="lectureStartTime"
                        defaultValue={initial?.lectureStartTime ?? ""}
                        className={inputClass}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs">
                      {t(lang, "endTimeLabel")}
                      <input
                        type="time"
                        name="lectureEndTime"
                        defaultValue={initial?.lectureEndTime ?? ""}
                        className={inputClass}
                      />
                    </label>
                  </div>
                  <p style={{ fontSize: 11, color: "var(--color-neutral-600)", margin: "5px 0 0" }}>
                    {t(lang, "lectureTimeHint")}
                  </p>
                </div>
                <div className="field">
                  <span className={labelClass} id={`${id}-colorTagOptional`}>{t(lang, "colorTagOptional")}</span>
                  <div role="group" aria-labelledby={`${id}-colorTagOptional`} className="flex flex-wrap items-center gap-2">
                    <label className="swatch flex items-center gap-1 text-sm">
                      <input
                        type="radio"
                        name="color"
                        value=""
                        defaultChecked={!initial?.color}
                      />
                      {t(lang, "none")}
                    </label>
                    {COLORS.map(([c, colorName]) => (
                      <label key={c} className="swatch cursor-pointer">
                        <input
                          type="radio"
                          name="color"
                          value={c}
                          aria-label={t(lang, colorName)}
                          defaultChecked={initial?.color === c}
                          className="peer sr-only"
                        />
                        <span
                          className="block h-6 w-6 rounded-full ring-offset-2 ring-offset-[var(--color-surface)] peer-checked:ring-2 peer-checked:ring-[var(--color-accent)]"
                          style={{ backgroundColor: c }}
                        />
                      </label>
                    ))}
                  </div>
                </div>
                <div className="dialog-actions">
                  <button type="button" onClick={close} className={btnSecondary}>
                    {t(lang, "cancel")}
                  </button>
                  <button type="submit" disabled={pending} className={btnPrimary}>
                    {pending ? t(lang, "saving") : t(lang, "save")}
                  </button>
                </div>
              </div>
            )}
          </ActionForm>
          {footer && <div style={{ borderTop: "1px solid var(--color-divider)", paddingTop: 12 }}>{footer}</div>}
        </>
      )}
    </Modal>
  );
}
