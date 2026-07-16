"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { bulkDeleteJobsAction, bulkSetJobStatusAction } from "@/app/admin/jobs/actions";
import { EmploymentType, Job, JobStatus } from "@/lib/types";
import { LiveLink } from "@/components/admin/live-link";
import { PencilIcon, SearchIcon } from "@/components/ui/icons";

const STATUS_OPTIONS: JobStatus[] = ["DRAFT", "PUBLISHED"];

const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
};

export function AdminJobsTable({ jobs }: { jobs: Job[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | JobStatus>("");
  const [employmentType, setEmploymentType] = useState<"" | EmploymentType>("");
  const [categoryId, setCategoryId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const job of jobs) {
      if (job.category) map.set(job.category.id, job.category.name);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (status && job.status !== status) return false;
      if (employmentType && job.employment_type !== employmentType) return false;
      if (categoryId && job.category?.id !== categoryId) return false;
      if (q) {
        const haystack = [job.title, job.company_name, job.category?.name, ...job.tags.map((t) => t.name)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, search, status, employmentType, categoryId]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((job) => selected.has(job.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filtered.forEach((job) => next.delete(job.id));
      } else {
        filtered.forEach((job) => next.add(job.id));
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

  function runBulk(action: () => Promise<{ succeeded: number; failed: number }>, verb: string) {
    startTransition(async () => {
      const result = await action();
      setMessage(
        result.failed > 0
          ? `${verb}: ${result.succeeded} succeeded, ${result.failed} failed.`
          : `${verb} ${result.succeeded} job${result.succeeded === 1 ? "" : "s"}.`,
      );
      setSelected(new Set());
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, company, category, tags…"
            className="w-full rounded-md border border-border bg-surface py-2 pl-8 pr-3 text-sm"
          />
        </div>
        <select
          value={employmentType}
          onChange={(e) => setEmploymentType(e.target.value as EmploymentType | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All employment types</option>
          {(Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((t) => (
            <option key={t} value={t}>
              {EMPLOYMENT_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as JobStatus | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">
          {filtered.length} of {jobs.length}
        </span>
      </div>

      {message && (
        <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">{message}</div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() => runBulk(() => bulkSetJobStatusAction(Array.from(selected), "PUBLISHED"), "Published")}
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Publish
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => runBulk(() => bulkSetJobStatusAction(Array.from(selected), "DRAFT"), "Unpublished")}
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Unpublish
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm(`Delete ${selected.size} job(s)? This cannot be undone.`)) return;
              runBulk(() => bulkDeleteJobsAction(Array.from(selected)), "Deleted");
            }}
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
        <p className="text-sm text-muted">No jobs match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="w-8 py-2 pl-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-border"
                    aria-label="Select all"
                  />
                </th>
                <th className="py-2 pr-3">Job</th>
                <th className="py-2 pr-3">Employment type</th>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((job) => (
                <tr key={job.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2 pl-3">
                    <input
                      type="checkbox"
                      checked={selected.has(job.id)}
                      onChange={() => toggleOne(job.id)}
                      className="h-4 w-4 rounded border-border"
                      aria-label={`Select ${job.title}`}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Link href={`/admin/jobs/${job.id}/edit`} className="block min-w-0">
                      <span className="block truncate font-medium text-foreground">
                        {job.title} <span className="font-normal text-muted">· {job.company_name}</span>
                      </span>
                      {job.tags.length > 0 && (
                        <span className="block truncate text-xs text-muted">
                          {job.tags.map((t) => t.name).join(", ")}
                        </span>
                      )}
                    </Link>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{EMPLOYMENT_TYPE_LABELS[job.employment_type]}</td>
                  <td className="py-2 pr-3 text-muted">{job.location ?? "—"}</td>
                  <td className="py-2 pr-3 text-muted">{job.category?.name ?? "—"}</td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        job.status === "PUBLISHED"
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/jobs/${job.id}/edit`}
                        aria-label="Edit job"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
                      >
                        <PencilIcon />
                      </Link>
                      {job.status === "PUBLISHED" && <LiveLink href={`/jobs/${job.slug}`} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
