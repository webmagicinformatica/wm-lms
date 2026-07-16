"use client";

import { useState } from "react";

import { bookAdvisorSlotAction } from "@/app/talk-to-advisor/actions";
import { AdvisorSlotPublic } from "@/lib/types";
import { AdvisorSlotCalendar } from "@/components/advisor-slot-calendar";
import { CalendarIcon, CheckCircleIcon, ClockIcon } from "@/components/ui/icons";

const fieldClass =
  "rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted";

function formatSlotTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function TalkToAdvisorForm({ slots }: { slots: AdvisorSlotPublic[] }) {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedSlotTime, setConfirmedSlotTime] = useState<string | null>(null);
  const [confirmedMeetLink, setConfirmedMeetLink] = useState<string | null>(null);

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) ?? null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlotId || !name.trim() || !email.trim() || !phone.trim()) return;
    setSaving(true);
    setError(null);
    const result = await bookAdvisorSlotAction(selectedSlotId, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      message: message.trim(),
    });
    setSaving(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setConfirmedSlotTime(selectedSlot ? formatSlotTime(selectedSlot.starts_at) : null);
    setConfirmedMeetLink(result.enquiry.meet_link);
  }

  if (confirmedSlotTime) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/10 via-surface to-surface p-10 text-center shadow-sm">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
          <CheckCircleIcon className="h-8 w-8" />
        </span>
        <h3 className="text-xl font-bold text-foreground">You&apos;re booked!</h3>
        <p className="max-w-sm text-sm text-muted">
          One of our advisors will call you on{" "}
          <span className="font-semibold text-foreground">{confirmedSlotTime}</span>. We&apos;ve also
          sent a confirmation to your email.
        </p>
        {confirmedMeetLink && (
          <a
            href={confirmedMeetLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Join via Google Meet
          </a>
        )}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
          <CalendarIcon className="h-6 w-6" />
        </span>
        <p className="text-sm text-muted">
          No advisor slots are open right now. Please reach out via the{" "}
          <a href="/contact" className="font-medium text-accent hover:underline">
            contact page
          </a>{" "}
          instead and we&apos;ll get back to you.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-8 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8"
    >
      <div>
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
            1
          </span>
          <h3 className="text-base font-semibold text-foreground">Pick a date &amp; time</h3>
        </div>
        <AdvisorSlotCalendar slots={slots} selectedSlotId={selectedSlotId} onSelectSlot={setSelectedSlotId} />
      </div>

      {selectedSlotId && selectedSlot && (
        <div className="flex flex-col gap-4 border-t border-border pt-6">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
              2
            </span>
            <h3 className="text-base font-semibold text-foreground">Your details</h3>
          </div>

          <div className="flex w-fit items-center gap-2 rounded-md bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
            <ClockIcon className="h-3.5 w-3.5" />
            {formatSlotTime(selectedSlot.starts_at)}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              required
              className={fieldClass}
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              required
              className={fieldClass}
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number"
              required
              className={fieldClass}
            />
          </div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What would you like to discuss? (optional)"
            rows={3}
            className={fieldClass}
          />
          <button
            type="submit"
            disabled={saving}
            className="self-start rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? "Booking..." : "Confirm booking"}
          </button>
          {error && <span className="text-xs text-red-600">{error}</span>}
        </div>
      )}
    </form>
  );
}
