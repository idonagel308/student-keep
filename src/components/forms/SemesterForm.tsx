"use client";

import { useId } from "react";
import { Modal } from "@/components/Modal";
import { ActionForm, type ActionState } from "@/components/ActionForm";
import { inputClass, labelClass, btnPrimary, btnSecondary } from "@/components/ui";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";

type SemesterValues = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
};

export function SemesterForm({
  action,
  initial,
  triggerLabel,
  triggerClassName,
  triggerAriaLabel,
  title,
  footer,
  lang,
}: {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: SemesterValues;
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
                {initial && <input type="hidden" name="id" value={initial.id} />}
                <div className="field">
                  <label className={labelClass} htmlFor={`${id}-semesterName`}>{t(lang, "semesterName")}</label>
                  <input id={`${id}-semesterName`}
                    name="name"
                    required
                    defaultValue={initial?.name}
                    placeholder={t(lang, "phSemester")}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-startDate`}>{t(lang, "startDate")}</label>
                    <input id={`${id}-startDate`}
                      type="date"
                      name="startDate"
                      required
                      defaultValue={initial?.startDate}
                      className={inputClass}
                    />
                  </div>
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-endDate`}>{t(lang, "endDate")}</label>
                    <input id={`${id}-endDate`}
                      type="date"
                      name="endDate"
                      required
                      defaultValue={initial?.endDate}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="dialog-actions">
                  <button
                    type="button"
                    onClick={close}
                    className={btnSecondary}
                  >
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
