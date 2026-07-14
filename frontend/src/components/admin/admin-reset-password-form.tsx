"use client";

import { useState } from "react";

import { SubmitButton } from "@/components/ui/submit-button";
import { LockIcon } from "@/components/ui/icons";

export function AdminResetPasswordForm({
  action,
}: {
  action: (formData: FormData) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm hover:bg-background"
      >
        <LockIcon className="h-3.5 w-3.5" />
        Reset password
      </button>
    );
  }

  return (
    <form
      action={action}
      className="flex w-64 flex-col gap-2 rounded-md border border-border bg-background p-3"
    >
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        New password
        <input
          type="password"
          name="new_password"
          required
          minLength={8}
          className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Confirm password
        <input
          type="password"
          name="confirm_password"
          required
          minLength={8}
          className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm"
        />
      </label>
      <div className="flex gap-2">
        <SubmitButton
          className="rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
          pendingLabel="Resetting..."
        >
          Confirm reset
        </SubmitButton>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-surface"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
