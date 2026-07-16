import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Event, EventRegistration } from "@/lib/types";
import { AdminEventsTable, EventRow } from "@/components/admin/admin-events-table";
import { AdminPageTabs, CLASSROOMS_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const events = await apiFetch<Event[]>("/api/admin/events");
  const pageEvents = events.slice((page - 1) * pageSize, page * pageSize);

  const registrationCounts = await Promise.all(
    pageEvents.map((event) =>
      apiFetch<EventRegistration[]>(`/api/admin/events/${event.id}/registrations`).then((regs) => regs.length),
    ),
  );

  const pageRows: EventRow[] = pageEvents.map((event, i) => ({
    ...event,
    registrationCount: registrationCounts[i],
  }));

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={CLASSROOMS_TABS} />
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

      {events.length === 0 ? (
        <p className="text-sm text-muted">No events yet.</p>
      ) : (
        <>
          <div className="flex justify-end">
            <PageSizeSelect pageSize={pageSize} basePath="/admin/events" searchParams={{}} />
          </div>
          <AdminEventsTable events={pageRows} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={events.length}
            basePath="/admin/events"
            searchParams={{ page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
