import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { InstructorSlot } from "@/lib/types";
import { deleteOfficeHourSlotAction } from "@/app/instructor/office-hours/actions";
import { AddOfficeHourForm } from "@/components/instructor/add-office-hour-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { TrashIcon } from "@/components/ui/icons";

function formatSlot(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function partitionSlots(slots: InstructorSlot[]) {
  const now = Date.now();
  return {
    upcoming: slots.filter((s) => new Date(s.ends_at).getTime() > now),
    past: slots.filter((s) => new Date(s.ends_at).getTime() <= now),
  };
}

export default async function OfficeHoursPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN", "INSTRUCTOR");
  const { error } = await searchParams;
  const slots = await apiFetch<InstructorSlot[]>("/api/instructor/slots");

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
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <AddOfficeHourForm />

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
                    <span className="text-xs text-accent">
                      Booked by {slot.student_name}
                      {slot.topic ? ` — ${slot.topic}` : ""}
                    </span>
                  ) : (
                    <span className="text-xs text-muted">Open</span>
                  )}
                </div>
                {slot.status === "OPEN" && (
                  <form action={deleteOfficeHourSlotAction.bind(null, slot.id)}>
                    <SubmitButton
                      ariaLabel="Delete slot"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-500/10 hover:text-red-600"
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
    </main>
  );
}
