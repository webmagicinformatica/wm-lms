"use client";

import { useFormStatus } from "react-dom";

/**
 * Disables itself while its enclosing form's action is pending, so a slow
 * network round-trip (or an impatient double-click) can't submit the same
 * Server Action twice and create duplicate rows. `disabled` can additionally
 * force it off regardless of pending state (e.g. a move-up button at the
 * top of a list).
 */
export function SubmitButton({
  children,
  className,
  disabled = false,
  pendingLabel = "Saving...",
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  pendingLabel?: string;
  ariaLabel?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={disabled || pending} className={className} aria-label={ariaLabel}>
      {pending ? pendingLabel : children}
    </button>
  );
}
