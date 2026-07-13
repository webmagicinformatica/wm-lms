import Link from "next/link";

import { Event } from "@/lib/types";

export function ClassroomEventsList({
  classroomId,
  events,
}: {
  classroomId: string;
  events: Event[];
}) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Events</h2>

      {events.length === 0 ? (
        <p className="text-sm text-muted">No events linked to this classroom yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {events.map((event) => (
            <li
              key={event.id}
              className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
            >
              <span>
                {event.title} <span className="text-xs text-muted">({event.type})</span>
              </span>
              <Link
                href={`/admin/events/${event.id}/edit`}
                className="text-xs text-accent hover:underline"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link
        href={`/admin/events/new?classroom_id=${classroomId}`}
        className="self-start rounded-md border border-border px-3 py-1.5 text-sm hover:bg-background"
      >
        + New event for this classroom
      </Link>
    </section>
  );
}
