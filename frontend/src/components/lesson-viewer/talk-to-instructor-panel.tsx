"use client";

import { useState } from "react";

import {
  bookInstructorSlotAction,
  cancelInstructorBookingAction,
} from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { InstructorSlot, InstructorSlotPublic } from "@/lib/types";
import { ClockIcon } from "@/components/ui/icons";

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
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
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
      setSelectedSlotId(null);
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
      <div className="flex flex-col gap-2 text-sm">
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
          className="self-start rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground disabled:opacity-50"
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
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted">One 30-minute session per week.</p>
      <div className="flex flex-col gap-1.5">
        {slots.map((slot) => (
          <button
            key={slot.id}
            type="button"
            onClick={() => setSelectedSlotId(slot.id)}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
              selectedSlotId === slot.id
                ? "border-accent bg-accent/10 text-accent"
                : "border-border text-foreground hover:bg-background"
            }`}
          >
            <ClockIcon className="h-3.5 w-3.5 shrink-0" />
            {formatSlotTime(slot.starts_at)}
          </button>
        ))}
      </div>
      {selectedSlotId && (
        <div className="flex flex-col gap-2 border-t border-border pt-2">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="What do you need help with? (optional)"
            rows={2}
            className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted"
          />
          <button
            type="button"
            onClick={handleBook}
            disabled={saving}
            className="self-start rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? "Booking..." : "Confirm booking"}
          </button>
        </div>
      )}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
