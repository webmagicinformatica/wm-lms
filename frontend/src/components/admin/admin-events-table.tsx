"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { bulkDeleteEventsAction, bulkSetEventVisibilityAction } from "@/app/admin/events/actions";
import { Event, EventType } from "@/lib/types";
import { LiveLink } from "@/components/admin/live-link";
import { PencilIcon, SearchIcon } from "@/components/ui/icons";

export type EventRow = Event & {
  registrationCount: number;
};

const TYPE_LABELS: Record<EventType, string> = {
  BATCH_ANNOUNCEMENT: "Batch announcement",
  DEMO_LECTURE: "Demo lecture",
};

export function AdminEventsTable({ events }: { events: EventRow[] }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"" | EventType>("");
  const [visibility, setVisibility] = useState<"" | "public" | "private">("");
  const [categoryId, setCategoryId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of events) {
      if (e.category) map.set(e.category.id, e.category.name);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (type && e.type !== type) return false;
      if (visibility === "public" && !e.is_public) return false;
      if (visibility === "private" && e.is_public) return false;
      if (categoryId && e.category?.id !== categoryId) return false;
      if (q) {
        const haystack = [e.title, e.category?.name, e.classroom?.title, ...e.tags.map((t) => t.name)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [events, search, type, visibility, categoryId]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((e) => selected.has(e.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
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

  function runBulk(action: () => Promise<{ succeeded: number; failed: number }>, verb: string) {
    startTransition(async () => {
      const result = await action();
      setMessage(
        result.failed > 0
          ? `${verb}: ${result.succeeded} succeeded, ${result.failed} failed.`
          : `${verb} ${result.succeeded} event${result.succeeded === 1 ? "" : "s"}.`,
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
            placeholder="Search title, classroom, category, tags…"
            className="w-full rounded-md border border-border bg-surface py-2 pl-8 pr-3 text-sm"
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as EventType | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          {(Object.keys(TYPE_LABELS) as EventType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as "" | "public" | "private")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All visibility</option>
          <option value="public">Public</option>
          <option value="private">Private</option>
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
          {filtered.length} of {events.length}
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
            onClick={() =>
              runBulk(() => bulkSetEventVisibilityAction(Array.from(selected), true), "Made public")
            }
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Make public
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              runBulk(() => bulkSetEventVisibilityAction(Array.from(selected), false), "Made private")
            }
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Make private
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm(`Delete ${selected.size} event(s)? This cannot be undone.`)) return;
              runBulk(() => bulkDeleteEventsAction(Array.from(selected)), "Deleted");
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
        <p className="text-sm text-muted">No events match these filters.</p>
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
                <th className="py-2 pr-3">Event</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Starts</th>
                <th className="py-2 pr-3">Classroom</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Visibility</th>
                <th className="py-2 pr-3">Registrations</th>
                <th className="py-2 pr-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((event) => (
                <tr key={event.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2 pl-3">
                    <input
                      type="checkbox"
                      checked={selected.has(event.id)}
                      onChange={() => toggleOne(event.id)}
                      className="h-4 w-4 rounded border-border"
                      aria-label={`Select ${event.title}`}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Link href={`/admin/events/${event.id}/edit`} className="block min-w-0">
                      <span className="block truncate font-medium text-foreground">{event.title}</span>
                      {event.tags.length > 0 && (
                        <span className="block truncate text-xs text-muted">
                          {event.tags.map((t) => t.name).join(", ")}
                        </span>
                      )}
                    </Link>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{TYPE_LABELS[event.type]}</td>
                  <td className="py-2 pr-3 text-xs text-muted">{new Date(event.starts_at).toLocaleString()}</td>
                  <td className="py-2 pr-3 text-muted">{event.classroom?.title ?? "—"}</td>
                  <td className="py-2 pr-3 text-muted">{event.category?.name ?? "—"}</td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        event.is_public
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-background text-muted"
                      }`}
                    >
                      {event.is_public ? "Public" : "Private"}
                    </span>
                  </td>
                  <td className="py-2 pr-3">{event.registrationCount}</td>
                  <td className="py-2 pr-3">
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/events/${event.id}/edit`}
                        aria-label="Edit event"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
                      >
                        <PencilIcon />
                      </Link>
                      {event.is_public && <LiveLink href={`/events/${event.id}`} />}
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
