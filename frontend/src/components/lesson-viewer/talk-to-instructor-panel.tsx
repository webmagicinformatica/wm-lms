"use client";

import { useState } from "react";

import {
  bookInstructorSlotAction,
  cancelInstructorBookingAction,
} from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { InstructorSlot, InstructorSlotPublic } from "@/lib/types";
import { ChevronDownIcon, ClockIcon } from "@/components/ui/icons";

function formatSlotTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function TalkToInstructorPanel({
  instructorId,
  instructorName,
  slots,
  initialBooking,
}: {
  instructorId: string;
  instructorName: string;
  slots: InstructorSlotPublic[];
  initialBooking: InstructorSlot | null;
}) {
  const [booking, setBooking] = useState(initialBooking);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(slots[0]?.id ?? "");
  const [topic, setTopic] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleBook() {
    if (!selectedSlotId) return;
    setSaving(true);
    setError(null);
    try {
      const result = await bookInstructorSlotAction(instructorId, selectedSlotId, topic.trim() || null);
      setBooking(result);
      setTopic("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That slot was just taken -- pick another.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel() {
    if (!booking) return;
    setSaving(true);
    setError(null);
    try {
      await cancelInstructorBookingAction(instructorId, booking.id);
      setBooking(null);
    } catch {
      setError("Couldn't cancel. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (booking) {
    return (
      <div className="flex flex-col gap-2.5 rounded-xl border border-accent/25 bg-accent/5 p-3 text-sm">
        <p className="text-foreground">
          You&apos;re booked with {instructorName} on{" "}
          <span className="font-medium">{formatSlotTime(booking.starts_at)}</span>.
        </p>
        {booking.topic && <p className="text-xs text-muted">Topic: {booking.topic}</p>}
        {booking.meeting_url && (
          <a
            href={booking.meeting_url}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start text-xs font-medium text-accent hover:underline"
          >
            Join via Google Meet
          </a>
        )}
        <button
          type="button"
          onClick={handleCancel}
          disabled={saving}
          className="self-start rounded-full border border-border px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
        >
          {saving ? "Cancelling..." : "Cancel booking"}
        </button>
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <p className="text-xs text-muted">{instructorName} has no open slots right now. Check back soon.</p>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-xs text-muted">One 30-minute session per week.</p>
      <div className="relative flex items-center">
        <ClockIcon className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 shrink-0 text-muted" />
        <select
          value={selectedSlotId}
          onChange={(e) => setSelectedSlotId(e.target.value)}
          className="w-full appearance-none rounded-xl border border-border bg-background py-2 pl-8 pr-8 text-xs text-foreground outline-none transition-colors focus:border-accent/60 focus:ring-2 focus:ring-accent/25"
        >
          {slots.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {formatSlotTime(slot.starts_at)}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-2.5 h-3 w-3 shrink-0 text-muted" />
      </div>
      <textarea
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        placeholder="What do you need help with? (optional)"
        rows={2}
        className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/25"
      />
      <button
        type="button"
        onClick={handleBook}
        disabled={saving || !selectedSlotId}
        className="self-start rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-accent-foreground shadow-sm transition-all hover:bg-accent-hover hover:shadow disabled:opacity-50 disabled:shadow-none"
      >
        {saving ? "Booking..." : "Confirm booking"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
