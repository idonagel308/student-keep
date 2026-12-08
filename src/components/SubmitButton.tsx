"use client";

import { useFormStatus } from "react-dom";

/** A submit button that shows a spinner and refuses repeat presses while its form runs. */
export function SubmitButton({ disabled, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return <button {...props} type="submit" disabled={disabled || pending} aria-busy={pending || undefined} />;
}
