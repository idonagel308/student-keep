"use client";

import { useOptimistic, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { CheckIcon } from "@/components/icons";
import { t } from "@/lib/i18n/t";
import { pageLang } from "@/lib/i18n/pageLang";

/**
 * The watched/done checkbox. Flips the moment it's tapped and saves in the
 * background; the server's value takes over when the save finishes. If the
 * save fails it flips back and says so.
 */
export function CheckToggle({
  action,
  id,
  courseId,
  checked,
  labelWhenChecked,
  labelWhenUnchecked,
  style,
}: {
  action: (formData: FormData) => Promise<unknown>;
  id: string;
  courseId: string;
  checked: boolean;
  /** aria-labels for each state (plain strings so server components can pass them). */
  labelWhenChecked: string;
  labelWhenUnchecked: string;
  style?: React.CSSProperties;
}) {
  const [shown, setShown] = useOptimistic(checked);
  const [failed, setFailed] = useState(false);

  return (
    <form
      action={async (formData) => {
        setFailed(false);
        setShown(!shown);
        try {
          await action(formData);
        } catch (err) {
          unstable_rethrow(err); // redirects must still redirect
          setFailed(true);
        }
      }}
      style={{ position: "relative", ...style }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="courseId" value={courseId} />
      <button type="submit" className="check-box" aria-pressed={shown} aria-label={shown ? labelWhenChecked : labelWhenUnchecked}>
        <CheckIcon checked={shown} />
      </button>
      {failed && (
        <span role="alert" className="check-error">
          {t(pageLang(), "saveFailed")}
        </span>
      )}
    </form>
  );
}
