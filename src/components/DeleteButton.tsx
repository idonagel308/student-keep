"use client";

import { btnDanger } from "./ui";
import { SubmitButton } from "./SubmitButton";

export function DeleteButton({
  action,
  hidden,
  label = "Delete",
  ariaLabel,
  confirmMessage = "Are you sure? This cannot be undone.",
  className,
  onDone,
}: {
  action: (formData: FormData) => Promise<unknown>;
  hidden: Record<string, string>;
  label?: React.ReactNode;
  ariaLabel?: string;
  confirmMessage?: string;
  className?: string;
  /** Runs after the action, for callers that stay on screen. */
  onDone?: () => void;
}) {
  return (
    <form
      action={async (data) => {
        await action(data);
        onDone?.();
      }}
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton className={className ?? btnDanger} aria-label={ariaLabel}>
        {label}
      </SubmitButton>
    </form>
  );
}
