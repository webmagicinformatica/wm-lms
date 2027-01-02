"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

/**
 * Row selection for an admin table page: which of the visible rows are
 * ticked, plus select-all for the page. Selection is per page -- it's
 * cleared when the set of visible rows changes (paging, filtering), so a
 * bulk action never touches rows the admin can't see.
 */
export function useRowSelection(rowIds: string[]) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const idsKey = rowIds.join(",");

  // Reset on navigation to a different page/filter (React's "adjust state
  // when a prop changes" pattern, without an effect).
  const [prevKey, setPrevKey] = useState(idsKey);
  if (prevKey !== idsKey) {
    setPrevKey(idsKey);
    setSelected(new Set());
  }

  const allSelected = rowIds.length > 0 && rowIds.every((id) => selected.has(id));
  const someSelected = !allSelected && rowIds.some((id) => selected.has(id));

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rowIds));

  const clear = useCallback(() => setSelected(new Set()), []);

  const selectedIds = useMemo(() => rowIds.filter((id) => selected.has(id)), [rowIds, selected]);

  return {
    selectedIds,
    count: selectedIds.length,
    isSelected: (id: string) => selected.has(id),
    allSelected,
    someSelected,
    toggle,
    toggleAll,
    clear,
  };
}

const CHECKBOX_CLASS =
  "h-4 w-4 cursor-pointer rounded border-border accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Header checkbox: checked when every row on the page is, indeterminate when only some are. */
export function SelectAllCheckbox({
  checked,
  indeterminate,
  onChange,
  label = "Select all rows on this page",
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
  label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input ref={ref} type="checkbox" checked={checked} onChange={onChange} aria-label={label} className={CHECKBOX_CLASS} />
  );
}

export function RowCheckbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <input type="checkbox" checked={checked} onChange={onChange} aria-label={label} className={CHECKBOX_CLASS} />;
}

/** The "N selected · actions · Clear" strip shown above a table while rows are ticked. */
export function BulkActionBar({
  count,
  onClear,
  children,
}: {
  count: number;
  onClear: () => void;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-accent bg-surface px-3 py-2 text-sm"
    >
      <strong className="mr-auto font-semibold" aria-live="polite">
        {count} selected
      </strong>
      {children}
      <button
        type="button"
        onClick={onClear}
        className="min-h-9 rounded-lg px-3 text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
      >
        Clear
      </button>
    </div>
  );
}

export const BULK_BUTTON_CLASS =
  "inline-flex min-h-9 items-center gap-2 rounded-lg border border-border px-3 font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";

export const BULK_DANGER_BUTTON_CLASS =
  "inline-flex min-h-9 items-center gap-2 rounded-lg border border-danger/40 px-3 font-medium text-danger hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-danger disabled:opacity-50";

/**
 * Destructive-action confirmation that makes the admin type a word (DELETE)
 * before the confirm button enables. Built on <dialog>.showModal(), so focus
 * is trapped, Escape cancels and the page behind is inert.
 */
export function TypedConfirmDialog({
  open,
  title,
  description,
  confirmWord = "DELETE",
  pendingLabel = "Deleting…",
  confirmLabel,
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmWord?: string;
  pendingLabel?: string;
  confirmLabel: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const inputId = useId();
  const [typed, setTyped] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setTyped("");
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const matches = typed.trim() === confirmWord;

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(460px,calc(100%-32px))] rounded-2xl border border-border bg-surface p-6 text-foreground shadow-2xl backdrop:bg-black/60"
    >
      <form
        method="dialog"
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (matches && !pending) onConfirm();
        }}
      >
        <div
          aria-hidden="true"
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-danger/15 text-danger"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </svg>
        </div>
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div className="text-sm leading-relaxed text-muted">{description}</div>
        <label htmlFor={inputId} className="flex flex-col gap-1.5 text-sm">
          <span>
            Type <strong className="font-semibold">{confirmWord}</strong> to confirm
          </span>
          <input
            id={inputId}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoFocus
            className="min-h-11 rounded-lg border border-border bg-background px-3 focus-visible:outline-2 focus-visible:outline-accent"
          />
        </label>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-background focus-visible:outline-2 focus-visible:outline-accent"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!matches || pending}
            className="min-h-11 rounded-lg bg-danger px-4 text-sm font-semibold text-danger-foreground hover:bg-danger/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
