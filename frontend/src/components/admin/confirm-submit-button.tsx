"use client";

import { useId, useRef } from "react";
import { useFormStatus } from "react-dom";

/**
 * Submit button for destructive form actions: clicking it opens a modal
 * confirmation dialog instead of submitting straight away, and only the
 * dialog's confirm button submits the enclosing form. Uses the native
 * <dialog> element, so focus is trapped while it's open, Escape cancels, and
 * focus returns to the trigger afterwards. Disables itself while the form's
 * action is pending (same double-submit guard as SubmitButton).
 *
 *   <form action={deleteSectionAction.bind(null, courseId, section.id)}>
 *     <ConfirmSubmitButton message="Delete this section and detach its content?">
 *       Delete section
 *     </ConfirmSubmitButton>
 *   </form>
 */
export function ConfirmSubmitButton({
  children,
  message,
  confirmText = "Delete",
  title = "Are you sure?",
  className = "rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 transition-colors hover:bg-red-500/10 dark:border-red-500/40 dark:text-red-400",
  ariaLabel,
  pendingLabel = "Deleting…",
}: {
  children: React.ReactNode;
  message: React.ReactNode;
  confirmText?: string;
  title?: string;
  className?: string;
  ariaLabel?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const messageId = useId();

  function confirm() {
    dialogRef.current?.close();
    triggerRef.current?.form?.requestSubmit();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={pending}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={className}
      >
        {pending ? pendingLabel : children}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-5">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          <div id={messageId} className="text-sm text-muted">
            {message}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 rounded-md border border-border px-4 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              className="min-h-10 rounded-md bg-red-700 px-4 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              {confirmText}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
