"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { EyeIcon } from "@/components/ui/icons";
import { CourseStatus } from "@/lib/types";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

type StatusAction = (formData: FormData) => void | Promise<void>;

const STATUS_LABELS: Record<CourseStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  COMING_SOON: "Coming soon",
  ARCHIVED: "Archived",
};

const STATUS_PILL: Record<CourseStatus, string> = {
  DRAFT: "border-border bg-background text-muted",
  PUBLISHED: "border-success/30 bg-success/10 text-success",
  COMING_SOON: "border-sky-600/30 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  ARCHIVED: "border-border bg-background text-muted",
};

const ghostBtn =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60";
const primaryBtn =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:opacity-60";

// Minute ticker for the "last saved N min ago" label. A store (rather than
// state set in an effect) so the server render and hydration agree: the
// server snapshot is null and the relative time only appears client-side.
function subscribeMinute(callback: () => void) {
  const id = window.setInterval(callback, 30_000);
  return () => window.clearInterval(id);
}
function minuteSnapshot() {
  return Math.floor(Date.now() / 30_000) * 30_000;
}
function serverSnapshot() {
  return null;
}

function relativeTime(iso: string, now: number) {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Sticky header of the course editor: breadcrumb, title, status pill, save
 * state, and the Preview / Save / Publish actions. Save submits the
 * Details/Pricing/SEO/Certificate form by id (it lives further down the
 * page, outside this bar); Publish/Unpublish post the existing
 * publishCourseAction. Tracks unsaved edits in that form to show
 * "Unsaved changes" and warn before leaving or before a status change
 * (which reloads the editor) would drop them.
 */
export function CourseSaveBar({
  formId,
  title,
  status,
  updatedAt,
  previewHref,
  coursesHref,
  publishAction,
  comingSoonAction,
  draftAction,
}: {
  formId: string;
  title: string;
  status: CourseStatus;
  updatedAt: string | null;
  previewHref: string | null;
  coursesHref: string;
  publishAction: StatusAction;
  comingSoonAction: StatusAction;
  draftAction: StatusAction;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = new URLSearchParams(searchParams.toString());
  query.delete("error");
  const returnTo = query.size > 0 ? `${pathname}?${query.toString()}` : pathname;

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const now = useSyncExternalStore(subscribeMinute, minuteSnapshot, serverSnapshot);

  // A save (or failed save) ends in a redirect: a new updatedAt or a new
  // ?error= means the round-trip finished, so reset the save state.
  const settleKey = `${updatedAt}|${searchParams.get("error") ?? ""}`;
  const [lastSettleKey, setLastSettleKey] = useState(settleKey);
  if (lastSettleKey !== settleKey) {
    setLastSettleKey(settleKey);
    setSaving(false);
    if (!searchParams.get("error")) setDirty(false);
  }

  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;
    const markDirty = () => setDirty(true);
    const onSubmit = () => {
      setSaving(true);
    };
    form.addEventListener("input", markDirty);
    form.addEventListener("change", markDirty);
    form.addEventListener("submit", onSubmit);
    return () => {
      form.removeEventListener("input", markDirty);
      form.removeEventListener("change", markDirty);
      form.removeEventListener("submit", onSubmit);
    };
  }, [formId]);

  useEffect(() => {
    if (!dirty || saving) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  // With unsaved meta edits, a status change asks first (same dialog as the
  // editor's deletes) because its redirect reloads the editor.
  const statusForm = (action: StatusAction, label: string, primary: boolean) => (
    <form action={action}>
      <input type="hidden" name="return_to" value={returnTo} />
      {dirty ? (
        <ConfirmSubmitButton
          className={primary ? primaryBtn : ghostBtn}
          title="Discard unsaved changes?"
          message="Changing the status reloads the editor, so your unsaved changes will be lost. Save first to keep them."
          confirmLabel={`Discard and ${label.charAt(0).toLowerCase()}${label.slice(1)}`}
          pendingLabel="Updating…"
        >
          {label}
        </ConfirmSubmitButton>
      ) : (
        <button type="submit" className={primary ? primaryBtn : ghostBtn}>
          {label}
        </button>
      )}
    </form>
  );

  let saveState: React.ReactNode;
  if (saving) saveState = "Saving…";
  else if (dirty)
    saveState = (
      <>
        <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
        Unsaved changes
        {updatedAt && now !== null && <> · last saved {relativeTime(updatedAt, now)}</>}
      </>
    );
  else if (updatedAt && now !== null) saveState = <>All changes saved · {relativeTime(updatedAt, now)}</>;
  else saveState = null;

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-2 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:pt-4">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="hidden text-xs text-muted sm:block">
          <ol className="flex items-center gap-1">
            <li>
              <Link href={coursesHref} className="hover:text-foreground hover:underline">
                Courses
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="min-w-0 truncate">
              {title}
            </li>
          </ol>
        </nav>
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 truncate text-lg font-semibold sm:text-xl">{title}</h1>
          <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_PILL[status]}`}>
            {STATUS_LABELS[status]}
          </span>
          <span role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs text-muted">
            {saveState}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {previewHref ? (
          <a
            href={previewHref}
            target="_blank"
            rel="noopener noreferrer"
            className={ghostBtn}
            title={
              status === "DRAFT" || status === "ARCHIVED"
                ? "Not public yet: only admins and this course's instructor can open the page."
                : undefined
            }
          >
            <EyeIcon className="h-4 w-4" />
            Preview
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <span
            className={`${ghostBtn} cursor-not-allowed text-muted`}
            title="Drafts have no public page yet. Publish or mark as coming soon to preview it."
          >
            <EyeIcon className="h-4 w-4" />
            Preview
            <span className="sr-only">unavailable: drafts have no public page until published or marked coming soon</span>
          </span>
        )}
        <button type="submit" form={formId} disabled={saving} className={ghostBtn}>
          {saving ? "Saving…" : "Save"}
        </button>
        {status === "DRAFT" && statusForm(comingSoonAction, "Mark as coming soon", false)}
        {status !== "DRAFT" && statusForm(draftAction, status === "PUBLISHED" ? "Unpublish" : "Back to draft", false)}
        {status !== "PUBLISHED" && statusForm(publishAction, "Publish", true)}
      </div>
    </div>
  );
}
