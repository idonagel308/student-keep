"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import {
  toggleLecture,
  uploadLectureSummary,
  removeLectureSummary,
  updateLecture,
  cancelLecture,
} from "@/app/actions/lectures";
import { DeleteButton } from "@/components/DeleteButton";
import { LectureForm } from "@/components/forms/LectureForm";
import { PdfFileInput } from "@/components/forms/PdfFileInput";
import { formatDate, formatDateInput } from "@/lib/format";
import { formatTimeRange, resolveLectureTime, type TimeRange } from "@/lib/lectureTime";
import { PdfIcon, AttachIcon } from "@/components/icons";
import { CheckToggle } from "@/components/CheckToggle";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";
import type { Lecture } from "@/generated/prisma/client";

export function LectureRow({
  lecture,
  courseTime,
  lang,
}: {
  lecture: Lecture;
  courseTime: TimeRange;
  lang: Lang;
}) {
  const [showUpload, setShowUpload] = useState(false);
  const time = formatTimeRange(
    resolveLectureTime({ startTime: lecture.startTime, endTime: lecture.endTime }, courseTime)
  );

  return (
    <li
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 12,
        padding: "10px 4px",
        borderBottom: "1px solid var(--color-divider)",
      }}
    >
      <CheckToggle
        action={toggleLecture}
        id={lecture.id}
        courseId={lecture.courseId}
        checked={lecture.watched}
        labelWhenChecked={t(lang, "markUnwatched")}
        labelWhenUnchecked={t(lang, "markWatched")}
      />

      <span style={{ flex: "none", fontSize: "11.5px", color: "var(--color-neutral-500)", width: 20 }}>
        {lecture.number}
      </span>

      <span style={{ minWidth: 0, flex: 1 }}>
        <span
          style={{
            display: "block",
            fontSize: 14,
            color: lecture.watched ? "var(--color-neutral-500)" : "var(--color-text)",
            textDecoration: lecture.watched ? "line-through" : "none",
          }}
        >
          <bdi>{lecture.title || t(lang, "lectureNumber", lecture.number)}</bdi>
        </span>
        <span style={{ display: "block", fontSize: 11.5, color: "var(--color-neutral-500)", fontFeatureSettings: "'tnum' 1" }}>
          {lecture.scheduledDate ? formatDate(lecture.scheduledDate, lang) : t(lang, "noDate")}
          {time && (
            // Isolated left-to-right so "10:00–12:00" isn't reordered in Hebrew;
            // the margin sits on the outer span so it follows the page direction.
            <span style={{ marginInlineStart: 8 }}>
              <bdi dir="ltr">{time}</bdi>
            </span>
          )}
        </span>
      </span>

      {lecture.summaryFileUrl ? (
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <a
            href={lecture.summaryFileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
            style={{ fontSize: 11, gap: 5 }}
            title={lecture.summaryFileName ?? t(lang, "summary")}
          >
            <PdfIcon />
            {t(lang, "summary")}
          </a>
          <DeleteButton
            action={removeLectureSummary}
            hidden={{ id: lecture.id, courseId: lecture.courseId }}
            label="✕"
            ariaLabel={t(lang, "removeSummary")}
            className="btn btn-icon btn-ghost-danger"
            confirmMessage={t(lang, "removeFileConfirm")}
          />
        </div>
      ) : showUpload ? (
        <ActionForm
          action={uploadLectureSummary}
          onSuccess={() => setShowUpload(false)}
          className="flex items-center gap-2"
        >
          {(pending) => (
            <>
              <input type="hidden" name="id" value={lecture.id} />
              <input type="hidden" name="courseId" value={lecture.courseId} />
              <div className="max-w-[220px]">
                <PdfFileInput name="file" required lang={lang} />
              </div>
              <button type="submit" disabled={pending} className="btn btn-primary" style={{ fontSize: 12 }}>
                {pending ? t(lang, "uploading") : t(lang, "upload")}
              </button>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="btn btn-ghost"
                style={{ fontSize: 12 }}
              >
                {t(lang, "cancel")}
              </button>
            </>
          )}
        </ActionForm>
      ) : (
        <button
          type="button"
          onClick={() => setShowUpload(true)}
          className="btn btn-icon btn-ghost"
          aria-label={t(lang, "attachSummary")}
        >
          <AttachIcon />
        </button>
      )}

      <LectureForm
        action={updateLecture}
        lang={lang}
        initial={{
          id: lecture.id,
          number: lecture.number,
          title: lecture.title,
          scheduledDate: lecture.scheduledDate ? formatDateInput(lecture.scheduledDate) : "",
          startTime: lecture.startTime,
          endTime: lecture.endTime,
        }}
        courseTimeLabel={formatTimeRange(courseTime)}
        footer={
          lecture.scheduledDate && !lecture.watched
            ? (close) => (
                <DeleteButton
                  onDone={close}
                  action={cancelLecture}
                  hidden={{ id: lecture.id }}
                  label={t(lang, "classCancelled")}
                  confirmMessage={t(lang, "cancelClassConfirm")}
                  className="btn btn-ghost-danger"
                />
              )
            : undefined
        }
      />
    </li>
  );
}
