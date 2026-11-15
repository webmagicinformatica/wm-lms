"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * The one confirm-before-submit button for destructive forms (admin deletes,
 * course-editor removes). Drop-in replacement for `SubmitButton`: the trigger
 * opens a native modal <dialog> (focus-trapped, Escape cancels) and only the
 * dialog's confirm button actually submits the enclosing form. Because the
 * dialog renders inside the <form>, hidden inputs and bound Server Actions
 * work unchanged.
 *
 *   <form action={deleteSectionAction.bind(null, courseId, section.id)}>
 *     <ConfirmSubmitButton title="Delete this section?" message="Its content is detached.">
 *       Delete section
 *     </ConfirmSubmitButton>
 *   </form>
 *
 * `confirmLabel` is the dialog's confirm button text (default "Delete").
 * `confirmText` additionally requires the admin to type an exact string
 * (e.g. the user's email) before the confirm button enables -- reserve it for
 * deletes that cascade widely.
 */
export function ConfirmSubmitButton({
  children,
  className = "rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 transition-colors hover:bg-red-500/10 dark:border-red-500/40 dark:text-red-400",
  ariaLabel,
  title = "Are you sure?",
  message,
  confirmLabel = "Delete",
  pendingLabel = "Deleting...",
  confirmText,
}: {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
  title?: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  confirmText?: string;
}) {
  const { pending } = useFormStatus();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const wasPending = useRef(false);
  const id = useId();

  // Close once the submission settles. On success the row usually vanishes
  // (or we redirect) anyway; on failure this returns the admin to the page.
  useEffect(() => {
    if (wasPending.current && !pending) dialogRef.current?.close();
    wasPending.current = pending;
  }, [pending]);

  function open() {
    setTyped("");
    dialogRef.current?.showModal();
    // React's autoFocus only fires on mount, not on showModal(), so move
    // focus explicitly: the type-to-confirm field, else the safe choice.
    (inputRef.current ?? cancelRef.current)?.focus();
  }

  function handleClose() {
    triggerRef.current?.focus();
  }

  const matches = confirmText === undefined || typed.trim() === confirmText;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={open}
        disabled={pending}
        className={className}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
      >
        {pending ? pendingLabel : children}
      </button>
      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={message ? `${id}-desc` : undefined}
        onClose={handleClose}
        // Escape fires "cancel"; block it mid-submit so the dialog can't
        // disappear while the request is still in flight.
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-border bg-surface p-5 text-left text-foreground shadow-2xl backdrop:bg-black/50"
      >
        <h2 id={`${id}-title`} className="text-base font-semibold">
          {title}
        </h2>
        {message && (
          <div id={`${id}-desc`} className="mt-2 text-sm text-muted">
            {message}
          </div>
        )}
        {confirmText !== undefined && (
          <label className="mt-4 flex flex-col gap-1.5 text-sm">
            <span>
              Type <span className="font-mono font-medium text-foreground">{confirmText}</span> to confirm
            </span>
            {/* No `name`, so the typed value is never posted with the form. */}
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              ref={inputRef}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={pending}
            ref={cancelRef}
            className="min-h-10 rounded-md border border-border px-4 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!matches || pending}
            className="min-h-10 rounded-md bg-red-700 px-4 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
