"use client";

import { useMemo, useState, useTransition } from "react";

import {
  bulkDeleteEnrollmentsAction,
  bulkUpdateEnrollmentsAction,
  deleteEnrollmentAction,
  updateEnrollmentAction,
  type EnrollmentEdit,
} from "@/app/admin/enrollments/actions";
import { AdminEnrollment, Course, EnrollmentSource, EnrollmentStatus } from "@/lib/types";
import { PencilIcon, TrashIcon } from "@/components/ui/icons";

const SOURCES: EnrollmentSource[] = ["FREE", "MANUAL", "PAID"];
const STATUSES: EnrollmentStatus[] = ["ACTIVE", "REVOKED"];

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Shared body for the single-row and bulk edit modals. `bulk` swaps every
// field to an opt-in "Don't change" default so a bulk save only touches the
// fields the admin actually set, leaving the rest of each row untouched.
function EnrollmentEditForm({
  title,
  courses,
  initial,
  bulk = false,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  title: string;
  courses: Course[];
  initial: { course_id: string; email: string; source: EnrollmentSource | ""; status: EnrollmentStatus | "" };
  bulk?: boolean;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (edit: EnrollmentEdit) => void;
}) {
  const [courseId, setCourseId] = useState(initial.course_id);
  const [email, setEmail] = useState(initial.email);
  const [source, setSource] = useState<EnrollmentSource | "">(initial.source);
  const [status, setStatus] = useState<EnrollmentStatus | "">(initial.status);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const edit: EnrollmentEdit = {};
    if (courseId && courseId !== initial.course_id) edit.course_id = courseId;
    if (email.trim() && email.trim() !== initial.email) edit.email = email.trim();
    if (source && source !== initial.source) edit.source = source;
    if (status && status !== initial.status) edit.status = status;
    onSubmit(edit);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-surface p-6"
      >
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>

        <label className="flex flex-col gap-1 text-sm">
          Course{bulk && <span className="text-xs text-muted"> (leave as-is to keep each row's course)</span>}
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-2 text-foreground"
          >
            <option value="">{bulk ? "Don't change" : "Select a course"}</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title} ({course.status})
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Student email{bulk && <span className="text-xs text-muted"> (leave blank to keep each row's student)</span>}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={bulk ? "Reassign all selected to this email" : "student@example.com"}
            className="rounded-md border border-border bg-background px-3 py-2 text-foreground"
          />
        </label>

        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Source
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as EnrollmentSource | "")}
              className="rounded-md border border-border bg-background px-3 py-2 text-foreground"
            >
              <option value="">{bulk ? "Don't change" : "Select"}</option>
              {SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as EnrollmentStatus | "")}
              className="rounded-md border border-border bg-background px-3 py-2 text-foreground"
            >
              <option value="">{bulk ? "Don't change" : "Select"}</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="rounded-md border border-border px-3 py-2 text-sm text-foreground hover:bg-background disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
          >
            {pending ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminEnrollmentsTable({
  enrollments,
  courses,
}: {
  enrollments: AdminEnrollment[];
  courses: Course[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminEnrollment | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [bulkEditing, setBulkEditing] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enrollments;
    return enrollments.filter(
      (e) =>
        e.user_name.toLowerCase().includes(q) ||
        e.user_email.toLowerCase().includes(q) ||
        e.course_title.toLowerCase().includes(q),
    );
  }, [enrollments, query]);

  const allSelected = filtered.length > 0 && filtered.every((e) => selected.has(e.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        filtered.forEach((e) => next.delete(e.id));
      } else {
        filtered.forEach((e) => next.add(e.id));
      }
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleDeleteOne(enrollment: AdminEnrollment) {
    if (!window.confirm(`Delete ${enrollment.user_name}'s enrollment in "${enrollment.course_title}"? This cannot be undone.`))
      return;
    setMessage(null);
    setPendingId(enrollment.id);
    startTransition(async () => {
      try {
        await deleteEnrollmentAction(enrollment.id);
      } catch {
        setMessage("Failed to delete enrollment.");
      } finally {
        setPendingId(null);
      }
    });
  }

  function handleBulkDelete() {
    if (!window.confirm(`Delete ${selected.size} enrollment(s)? This cannot be undone.`)) return;
    const ids = Array.from(selected);
    startTransition(async () => {
      const result = await bulkDeleteEnrollmentsAction(ids);
      setMessage(
        result.failed > 0
          ? `${result.succeeded} deleted, ${result.failed} failed.`
          : `Deleted ${result.succeeded} enrollment${result.succeeded === 1 ? "" : "s"}.`,
      );
      setSelected(new Set());
    });
  }

  function handleEditSubmit(edit: EnrollmentEdit) {
    if (!editing) return;
    if (Object.keys(edit).length === 0) {
      setEditing(null);
      return;
    }
    setEditError(null);
    startTransition(async () => {
      const result = await updateEnrollmentAction(editing.id, edit);
      if (result.error) {
        setEditError(result.error);
        return;
      }
      setMessage("Enrollment updated.");
      setEditing(null);
    });
  }

  function handleBulkEditSubmit(edit: EnrollmentEdit) {
    if (Object.keys(edit).length === 0) {
      setBulkEditing(false);
      return;
    }
    setEditError(null);
    const ids = Array.from(selected);
    startTransition(async () => {
      const result = await bulkUpdateEnrollmentsAction(ids, edit);
      setMessage(
        result.failed > 0
          ? `${result.succeeded} updated, ${result.failed} failed.`
          : `Updated ${result.succeeded} enrollment${result.succeeded === 1 ? "" : "s"}.`,
      );
      setBulkEditing(false);
      setSelected(new Set());
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by student name, email, or course..."
        className="max-w-sm rounded-md border border-border bg-surface px-3 py-2 text-sm"
      />

      {message && (
        <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">{message}</div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setEditError(null);
              setBulkEditing(true);
            }}
            className="rounded-md border border-border px-2.5 py-1 text-foreground hover:bg-background disabled:opacity-50"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleBulkDelete}
            className="rounded-md border border-red-300 px-2.5 py-1 text-red-600 hover:bg-red-500/10 disabled:opacity-50"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto text-muted hover:text-foreground"
          >
            Clear selection
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-sm text-muted">No enrollments found.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="w-8 py-2 pl-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-border"
                    aria-label="Select all"
                  />
                </th>
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 pr-3">Course</th>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Enrolled</th>
                <th className="py-2 pr-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2 pl-3">
                    <input
                      type="checkbox"
                      checked={selected.has(e.id)}
                      onChange={() => toggleOne(e.id)}
                      className="h-4 w-4 rounded border-border"
                      aria-label={`Select enrollment for ${e.user_name}`}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <div className="font-medium">{e.user_name}</div>
                    <div className="text-xs text-muted">{e.user_email}</div>
                  </td>
                  <td className="py-2 pr-3">{e.course_title}</td>
                  <td className="py-2 pr-3">{e.source}</td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        e.status === "ACTIVE" ? "bg-green-100 text-green-800" : "bg-background text-muted"
                      }`}
                    >
                      {e.status}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{formatDate(e.enrolled_at)}</td>
                  <td className="py-2 pr-3">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label="Edit enrollment"
                        disabled={isPending}
                        onClick={() => {
                          setEditError(null);
                          setEditing(e);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-accent/10 hover:text-accent disabled:opacity-50"
                      >
                        <PencilIcon />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete enrollment"
                        disabled={isPending && pendingId === e.id}
                        onClick={() => handleDeleteOne(e)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EnrollmentEditForm
          title={`Edit ${editing.user_name}'s enrollment`}
          courses={courses}
          initial={{
            course_id: editing.course_id,
            email: editing.user_email,
            source: editing.source,
            status: editing.status,
          }}
          pending={isPending}
          error={editError}
          onCancel={() => setEditing(null)}
          onSubmit={handleEditSubmit}
        />
      )}

      {bulkEditing && (
        <EnrollmentEditForm
          title={`Edit ${selected.size} enrollment${selected.size === 1 ? "" : "s"}`}
          courses={courses}
          bulk
          initial={{ course_id: "", email: "", source: "", status: "" }}
          pending={isPending}
          error={editError}
          onCancel={() => setBulkEditing(false)}
          onSubmit={handleBulkEditSubmit}
        />
      )}
    </div>
  );
}
