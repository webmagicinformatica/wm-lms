import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { InstructorAvailabilityRule, InstructorCalendarCc, InstructorSlotPage } from "@/lib/types";
import { deleteAvailabilityRuleAction, deleteOfficeHourSlotAction } from "@/app/instructor/office-hours/actions";
import { AddOfficeHourForm } from "@/components/instructor/add-office-hour-form";
import { AvailabilityRulesManager } from "@/components/instructor/availability-rules-manager";
import { CalendarCcForm } from "@/components/instructor/calendar-cc-form";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { SubmitButton } from "@/components/ui/submit-button";
import { TrashIcon } from "@/components/ui/icons";
import { notFound } from "next/navigation";
import { getSiteFeatures } from "@/lib/site-features";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;
const BASE_PATH = "/instructor/office-hours";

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

export default async function OfficeHoursPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; page?: string; page_size?: string }>;
}) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  // Office hours are live sessions; hidden from instructors while live
  // training is switched off (Admin > Site features). Admins keep access.
  if (session.role !== "ADMIN" && !(await getSiteFeatures()).live_training_enabled) notFound();
  const { error, page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const [{ items: slots, total }, rules, calendarCc] = await Promise.all([
    apiFetch<InstructorSlotPage>(`/api/instructor/slots?page=${page}&page_size=${pageSize}`),
    apiFetch<InstructorAvailabilityRule[]>("/api/instructor/availability-rules"),
    apiFetch<InstructorCalendarCc>("/api/instructor/calendar-cc"),
  ]);

  const { upcoming, past } = partitionSlots(slots);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Office Hours</h1>
        <p className="text-sm text-muted">
          Open time slots for students to book 1:1 doubt-solving sessions with you. Each slot is 30
          minutes; a student can book at most one per week with you. Booking is available to Premium
          subscribers only.
        </p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <AddOfficeHourForm />

      <AvailabilityRulesManager rules={rules} deleteAction={deleteAvailabilityRuleAction} />

      <CalendarCcForm calendarCcEmail={calendarCc.calendar_cc_email} />

      <div className="flex justify-end">
        <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={{}} />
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
                  <form action={deleteOfficeHourSlotAction.bind(null, slot.id)}>
                    <SubmitButton
                      ariaLabel="Delete slot"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                    >
                      <TrashIcon />
                    </SubmitButton>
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

      <Pagination page={page} pageSize={pageSize} total={total} basePath={BASE_PATH} searchParams={{ page_size: String(pageSize) }} />
    </main>
  );
}
