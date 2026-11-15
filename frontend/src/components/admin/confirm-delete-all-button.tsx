"use client";

import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

/**
 * Bulk "delete all" trigger. Wraps the action in a form so it shares the
 * accessible confirm dialog with every other admin delete; the Server Action
 * revalidates its own path, so no manual router.refresh() is needed.
 */
export function ConfirmDeleteAllButton({
  action,
  confirmMessage,
  label = "Delete all",
}: {
  action: () => Promise<void>;
  confirmMessage: string;
  label?: string;
}) {
  return (
    <form action={async () => action()}>
      <ConfirmSubmitButton
        title={`${label}?`}
        message={confirmMessage}
        confirmLabel={label}
        className="rounded-md border border-border px-3 py-2 text-sm text-red-600 hover:bg-background disabled:opacity-50"
      >
        {label}
      </ConfirmSubmitButton>
    </form>
  );
}
