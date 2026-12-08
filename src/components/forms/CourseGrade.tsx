"use client";

import { useId, useState } from "react";
import { Modal } from "@/components/Modal";
import { ActionForm } from "@/components/ActionForm";
import { setCourseGrade } from "@/app/actions/courses";
import { inputClass, labelClass, btnPrimary, btnSecondary } from "@/components/ui";
import { formatDate, formatDateInput } from "@/lib/format";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";

export function CourseGrade({
  courseId,
  examScore,
  passGrade,
  examDate,
  lang,
}: {
  courseId: string;
  examScore: number | null;
  passGrade: boolean;
  examDate: Date | null;
  lang: Lang;
}) {
  const id = useId();
  const [gradeMode, setGradeMode] = useState<"score" | "pass">(passGrade ? "pass" : "score");
  const graded = passGrade || examScore !== null;
  const passed = passGrade || (examScore !== null && examScore >= 60);
  const hasDetails = graded || examDate !== null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 20,
        flexWrap: "wrap",
        marginTop: 22,
      }}
    >
      <div style={{ flex: 1, minWidth: 130 }}>
        <div
          style={{
            fontSize: 10,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--color-accent)",
            marginBottom: 8,
          }}
        >
          {t(lang, "finalExam")}
        </div>
        {examDate && (
          <div style={{ fontSize: 12.5, color: "var(--color-neutral-600)", marginBottom: 4 }}>
            {formatDate(examDate, lang)}
          </div>
        )}
        <div
          style={{
            fontSize: passGrade ? 24 : 38,
            fontWeight: 600,
            lineHeight: passGrade ? 1.5 : 1,
            fontFeatureSettings: "'tnum' 1",
            color: !graded ? "var(--color-neutral-500)" : passed ? "var(--color-accent-700)" : "var(--color-accent-2)",
          }}
        >
          {passGrade ? t(lang, "passed") : examScore !== null ? examScore : "—"}
        </div>
        {!passGrade && (
          <div style={{ fontSize: 12, color: "var(--color-neutral-600)", marginTop: 8 }}>
            {graded ? (passed ? t(lang, "passed") : t(lang, "failed")) : t(lang, "notGradedYet")}
          </div>
        )}
      </div>
      <Modal
        closeLabel={t(lang, "close")}
        title={hasDetails ? t(lang, "editGrade") : t(lang, "enterGrade")}
        trigger={(open) => (
          <button type="button" onClick={open} className="btn btn-secondary" style={{ fontSize: "12.5px" }}>
            {hasDetails ? t(lang, "editGrade") : t(lang, "enterGrade")}
          </button>
        )}
      >
        {(close) => (
          <ActionForm action={setCourseGrade} onSuccess={close} resetOnSuccess={false}>
            {(pending) => (
              <div className="space-y-4">
                <input type="hidden" name="id" value={courseId} />
                <div className="field">
                  <label className={labelClass} htmlFor={`${id}-examDateLabel`}>{t(lang, "examDateLabel")}</label>
                  <input id={`${id}-examDateLabel`}
                    type="date"
                    name="examDate"
                    defaultValue={formatDateInput(examDate)}
                    className={inputClass}
                  />
                </div>
                <div className="field">
                  <span className={labelClass} id={`${id}-gradeTypeLabel`}>{t(lang, "gradeTypeLabel")}</span>
                  <div role="group" aria-labelledby={`${id}-gradeTypeLabel`} className="flex flex-wrap items-center gap-4">
                    <label className="radio">
                      <input
                        type="radio"
                        name="gradeMode"
                        value="score"
                        checked={gradeMode === "score"}
                        onChange={() => setGradeMode("score")}
                      />
                      <span className="dot" />
                      {t(lang, "numericGradeOption")}
                    </label>
                    <label className="radio">
                      <input
                        type="radio"
                        name="gradeMode"
                        value="pass"
                        checked={gradeMode === "pass"}
                        onChange={() => setGradeMode("pass")}
                      />
                      <span className="dot" />
                      {t(lang, "passGradeOption")}
                    </label>
                  </div>
                </div>
                {gradeMode === "score" && (
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-examScoreLabel`}>{t(lang, "examScoreLabel")}</label>
                    <input id={`${id}-examScoreLabel`}
                      type="number"
                      name="examScore"
                      min={0}
                      max={100}
                      step="0.1"
                      defaultValue={examScore ?? ""}
                      className={inputClass}
                    />
                    <p style={{ marginTop: 4, fontSize: 12, color: "var(--color-neutral-600)" }}>
                      {t(lang, "gradeOutOf100")}
                    </p>
                  </div>
                )}
                {gradeMode === "pass" && (
                  <p style={{ fontSize: 12, color: "var(--color-neutral-600)" }}>
                    {t(lang, "passGradeHint")}
                  </p>
                )}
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
        )}
      </Modal>
    </div>
  );
}
