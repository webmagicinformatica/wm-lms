import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import {
  AdminUserListResponse,
  InstructorAvailabilityRule,
  InstructorCalendarCc,
  InstructorSlotPage,
} from "@/lib/types";
import {
  deleteAdminAvailabilityRuleAction,
  deleteAdminOfficeHourSlotAction,
  deleteAllAdminOfficeHourSlotsAction,
} from "@/app/admin/office-hours/actions";
import { AddOfficeHourForm } from "@/components/instructor/add-office-hour-form";
import { AvailabilityRulesManager } from "@/components/instructor/availability-rules-manager";
import { CalendarCcForm } from "@/components/instructor/calendar-cc-form";
import { InstructorSelect } from "@/components/admin/instructor-select";
import { AdminPageTabs, BOOKINGS_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { ConfirmDeleteAllButton } from "@/components/admin/confirm-delete-all-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { TrashIcon } from "@/components/ui/icons";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;
const BASE_PATH = "/admin/office-hours";

function formatSlot(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function partitionSlots(slots: InstructorSlotPage["items"]) {
  const now = Date.now();
  return {
    upcoming: slots.filter((s) => new Date(s.ends_at).getTime() > now),
    past: slots.filter((s) => new Date(s.ends_at).getTime() <= now),
  };
}

export default async function AdminOfficeHoursPage({
  searchParams,
}: {
  searchParams: Promise<{ instructor_id?: string; error?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const {
    instructor_id: instructorId,
    error,
    page: pageParam,
    page_size: pageSizeParam,
  } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const [{ items: admins }, { items: instructorAccounts }] = await Promise.all([
    apiFetch<AdminUserListResponse>("/api/admin/users?role=ADMIN&page_size=100"),
    apiFetch<AdminUserListResponse>("/api/admin/users?role=INSTRUCTOR&page_size=100"),
  ]);
  const instructors = [...admins, ...instructorAccounts].sort((a, b) => a.name.localeCompare(b.name));

  const [{ items: slots, total }, rules, calendarCc]: [
    InstructorSlotPage,
    InstructorAvailabilityRule[],
    InstructorCalendarCc,
  ] = instructorId
    ? await Promise.all([
        apiFetch<InstructorSlotPage>(
          `/api/instructor/slots?instructor_id=${instructorId}&page=${page}&page_size=${pageSize}`,
        ),
        apiFetch<InstructorAvailabilityRule[]>(`/api/instructor/availability-rules?instructor_id=${instructorId}`),
        apiFetch<InstructorCalendarCc>(`/api/instructor/calendar-cc?instructor_id=${instructorId}`),
      ])
    : [{ items: [], total: 0, page: 1, page_size: pageSize }, [], { calendar_cc_email: null }];
  const { upcoming, past } = partitionSlots(slots);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={BOOKINGS_TABS} />

      <div>
        <h1 className="text-2xl font-semibold">Office Hours</h1>
        <p className="text-sm text-muted">
          Create or remove office-hour slots on behalf of any instructor. Instructors can also manage
          their own slots at Instructor &rarr; Office Hours.
        </p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <InstructorSelect instructors={instructors} selectedId={instructorId} basePath="/admin/office-hours" />

      {!instructorId ? (
        <p className="text-sm text-muted">Select an instructor above to manage their office hours.</p>
      ) : (
        <>
          <AddOfficeHourForm instructorId={instructorId} />

          <AvailabilityRulesManager
            rules={rules}
            instructorId={instructorId}
            deleteAction={deleteAdminAvailabilityRuleAction.bind(null, instructorId)}
          />

          <CalendarCcForm calendarCcEmail={calendarCc.calendar_cc_email} instructorId={instructorId} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <PageSizeSelect
              pageSize={pageSize}
              basePath={BASE_PATH}
              searchParams={{ instructor_id: instructorId }}
            />
            {total > 0 && (
              <ConfirmDeleteAllButton
                action={deleteAllAdminOfficeHourSlotsAction.bind(null, instructorId)}
                confirmMessage="Delete all of this instructor's office-hour slots? Booked slots are kept -- only open ones are removed."
              />
            )}
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Upcoming</h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted">No upcoming slots. Add one above.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
                {upcoming.map((slot) => (
                  <li key={slot.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-foreground">{formatSlot(slot.starts_at)}</span>
                      {slot.status === "BOOKED" ? (
                        <span className="flex flex-col gap-0.5 text-xs text-accent">
                          <span>
                            Booked by {slot.student_name}
                            {slot.topic ? ` — ${slot.topic}` : ""}
                          </span>
                          {slot.meeting_url && (
                            <a
                              href={slot.meeting_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-fit font-medium hover:underline"
                            >
                              Join via Google Meet
                            </a>
                          )}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">Open</span>
                      )}
                    </div>
                    {slot.status === "OPEN" && (
                      <form action={deleteAdminOfficeHourSlotAction.bind(null, slot.id, instructorId)}>
                        <ConfirmSubmitButton
                          ariaLabel="Delete slot"
                          title={`Delete the ${formatSlot(slot.starts_at)} slot?`}
                          message="This cannot be undone."
                          className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                        >
                          <TrashIcon />
                        </ConfirmSubmitButton>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {past.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Past</h2>
              <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border opacity-70">
                {past.map((slot) => (
                  <li key={slot.id} className="flex flex-col gap-0.5 px-4 py-3 text-sm">
                    <span className="font-medium text-foreground">{formatSlot(slot.starts_at)}</span>
                    <span className="text-xs text-muted">
                      {slot.status === "BOOKED" ? `Booked by ${slot.student_name}` : "Was open, not booked"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath={BASE_PATH}
            searchParams={{ instructor_id: instructorId, page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
