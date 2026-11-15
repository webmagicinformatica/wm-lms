import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AdvisorAvailabilityRule, AdvisorSlotPage } from "@/lib/types";
import { deleteAdvisorSlotAction, deleteAllAdvisorSlotsAction } from "@/app/admin/advisor/slots/actions";
import { AddAdvisorSlotForm } from "@/components/admin/add-advisor-slot-form";
import { AdvisorAvailabilityRulesManager } from "@/components/admin/advisor-availability-rules-manager";
import { AdminPageTabs, BOOKINGS_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { ConfirmDeleteAllButton } from "@/components/admin/confirm-delete-all-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { TrashIcon } from "@/components/ui/icons";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;
const BASE_PATH = "/admin/advisor/slots";

function formatSlot(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function partitionSlots(slots: AdvisorSlotPage["items"]) {
  const now = Date.now();
  return {
    upcoming: slots.filter((s) => new Date(s.ends_at).getTime() > now),
    past: slots.filter((s) => new Date(s.ends_at).getTime() <= now),
  };
}

export default async function AdvisorSlotsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const [{ items: slots, total }, rules] = await Promise.all([
    apiFetch<AdvisorSlotPage>(`/api/admin/advisor-slots?page=${page}&page_size=${pageSize}`),
    apiFetch<AdvisorAvailabilityRule[]>("/api/admin/advisor-availability-rules"),
  ]);

  const { upcoming, past } = partitionSlots(slots);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={BOOKINGS_TABS} />

      <div>
        <h1 className="text-2xl font-semibold">Talk to Advisor — Slots</h1>
        <p className="text-sm text-muted">
          Open time slots visitors can book a callback with an admissions advisor. Each slot is 30
          minutes and public — no login required to book.
        </p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <AddAdvisorSlotForm />

      <AdvisorAvailabilityRulesManager rules={rules} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={{}} />
        {total > 0 && (
          <ConfirmDeleteAllButton
            action={deleteAllAdvisorSlotsAction}
            confirmMessage="Delete all advisor slots? Booked slots are kept -- only open ones are removed."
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
                  <span className="text-xs text-muted">
                    {slot.status === "BOOKED" ? "Booked" : "Open"}
                    {slot.advisor_name ? ` — ${slot.advisor_name}` : ""}
                  </span>
                </div>
                {slot.status === "OPEN" && (
                  <form action={deleteAdvisorSlotAction.bind(null, slot.id)}>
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
                  {slot.status === "BOOKED" ? "Booked" : "Was open, not booked"}
                  {slot.advisor_name ? ` — ${slot.advisor_name}` : ""}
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
        searchParams={{ page_size: String(pageSize) }}
      />
    </main>
  );
}
