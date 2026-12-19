"use client";

import { useId } from "react";
import { Modal } from "@/components/Modal";
import { ActionForm, type ActionState } from "@/components/ActionForm";
import { PdfFileInput } from "@/components/forms/PdfFileInput";
import { inputClass, labelClass, btnPrimary, btnSecondary } from "@/components/ui";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";

type HomeworkValues = {
  id: string;
  name: string;
  details: string | null;
  dueDate: string;
  answerText: string | null;
  assignmentFileName: string | null;
  answerFileName: string | null;
};

export function HomeworkForm({
  action,
  courseId,
  initial,
  triggerLabel,
  triggerClassName,
  triggerAriaLabel,
  title,
  footer,
  lang,
}: {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  courseId: string;
  initial?: HomeworkValues;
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
              <input type="hidden" name="courseId" value={courseId} />
              {initial && <input type="hidden" name="id" value={initial.id} />}

              <div className="field">
                <label className={labelClass} htmlFor={`${id}-assignmentName`}>{t(lang, "assignmentName")}</label>
                <input id={`${id}-assignmentName`}
                  name="name"
                  required
                  defaultValue={initial?.name}
                  placeholder={t(lang, "phAssignment")}
                  className={inputClass}
                />
              </div>

              <div className="field">
                <label className={labelClass} htmlFor={`${id}-detailsLabel`}>{t(lang, "detailsLabel")}</label>
                <textarea id={`${id}-detailsLabel`}
                  name="details"
                  rows={3}
                  defaultValue={initial?.details ?? ""}
                  placeholder={t(lang, "phDetails")}
                  className={inputClass}
                />
              </div>

              <div className="field">
                <label className={labelClass} htmlFor={`${id}-dueDateLabel`}>{t(lang, "dueDateLabel")}</label>
                <input id={`${id}-dueDateLabel`}
                  type="date"
                  name="dueDate"
                  defaultValue={initial?.dueDate}
                  className={inputClass}
                />
              </div>

              <div className="field">
                <label className={labelClass} htmlFor={`${id}-assignmentPdfLabel`}>{t(lang, "assignmentPdfLabel")}</label>
                <PdfFileInput id={`${id}-assignmentPdfLabel`}
                  name="assignmentFile"
                  currentFileName={initial?.assignmentFileName}
                  lang={lang}
                />
              </div>

              <div
                className="rounded-lg p-3"
                style={{ border: "1px solid var(--color-divider)" }}
              >
                <p className="mb-2 text-sm font-medium">{t(lang, "myAnswer")}</p>
                <label className={labelClass} htmlFor={`${id}-typedAnswer`}>{t(lang, "typedAnswer")}</label>
                <textarea id={`${id}-typedAnswer`}
                  name="answerText"
                  rows={3}
                  defaultValue={initial?.answerText ?? ""}
                  placeholder={t(lang, "phAnswer")}
                  className={inputClass}
                />
                <div className="mt-3 field">
                  <label className={labelClass} htmlFor={`${id}-uploadAnswerPdf`}>{t(lang, "uploadAnswerPdf")}</label>
                  <PdfFileInput id={`${id}-uploadAnswerPdf`}
                    name="answerFile"
                    currentFileName={initial?.answerFileName}
                    lang={lang}
                  />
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
