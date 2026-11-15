"use client";

import { useId, useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * A submit button for destructive Server Action forms. Place it inside the
 * <form>. With `confirmText`, the admin must type that exact text (e.g. the
 * user's email) before the button enables -- `message` is shown above the
 * field. Without it, `message` is asked in a native confirm() on click.
 */
export function ConfirmSubmitButton({
  children,
  confirmText,
  message,
  className = "rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50",
  pendingLabel = "Working...",
}: {
  children: React.ReactNode;
  confirmText?: string;
  message: string;
  className?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  const [typed, setTyped] = useState("");
  const inputId = useId();

  if (!confirmText) {
    return (
      <button
        type="submit"
        disabled={pending}
        className={className}
        onClick={(e) => {
          if (!window.confirm(message)) e.preventDefault();
        }}
      >
        {pending ? pendingLabel : children}
      </button>
    );
  }

  const matches = typed.trim() === confirmText;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{message}</p>
      <label htmlFor={inputId} className="flex flex-col gap-1.5 text-sm">
        <span>
          Type <strong className="break-all font-semibold text-foreground">{confirmText}</strong> to confirm
        </span>
        <input
          id={inputId}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      </label>
      <div>
        <button type="submit" disabled={!matches || pending} className={className}>
          {pending ? pendingLabel : children}
        </button>
      </div>
    </div>
  );
}
