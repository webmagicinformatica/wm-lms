import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Event, EventRegistration } from "@/lib/types";
import { AdminEventsTable, EventRow } from "@/components/admin/admin-events-table";

export default async function AdminEventsPage() {
  await requireRole("ADMIN");
  const events = await apiFetch<Event[]>("/api/admin/events");

  const registrationCounts = await Promise.all(
    events.map((event) =>
      apiFetch<EventRegistration[]>(`/api/admin/events/${event.id}/registrations`).then((regs) => regs.length),
    ),
  );

  const rows: EventRow[] = events.map((event, i) => ({
    ...event,
    registrationCount: registrationCounts[i],
  }));

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Events</h1>
          <p className="text-sm text-muted">{events.length} total</p>
        </div>
        <Link
          href="/admin/events/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Event
        </Link>
      </div>

      {events.length === 0 ? <p className="text-sm text-muted">No events yet.</p> : <AdminEventsTable events={rows} />}
    </main>
  );
}
