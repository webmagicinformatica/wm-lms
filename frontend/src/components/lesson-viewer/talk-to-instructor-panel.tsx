"use client";

import { useState } from "react";

import {
  bookInstructorSlotAction,
  cancelInstructorBookingAction,
} from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { InstructorSlot, InstructorSlotPublic } from "@/lib/types";
import { ClockIcon } from "@/components/ui/icons";

/**
 * Pins locale + timeZone explicitly -- this is a client component, so it's
 * server-rendered for the initial paint and then hydrated. `toLocaleString()`
 * with no arguments falls back to the runtime's default locale/timezone,
 * which differs between the Node server and the browser and throws a
 * hydration mismatch (React error #418). Pinning both makes server and
 * client compute the identical string -- see
 * components/lesson-viewer/quiz-player.tsx's formatAttemptDate for the same
 * fix applied elsewhere in this codebase.
 */
function formatSlotTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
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
      <label className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus-within:border-accent/50">
        <ClockIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
        <select
          value={selectedSlotId}
          onChange={(e) => setSelectedSlotId(e.target.value)}
          className="w-full bg-transparent text-xs text-foreground outline-none"
        >
          {slots.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {formatSlotTime(slot.starts_at)}
            </option>
          ))}
        </select>
      </label>
      <textarea
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        placeholder="What do you need help with? (optional)"
        rows={2}
        className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none"
      />
      <button
        type="button"
        onClick={handleBook}
        disabled={saving || !selectedSlotId}
        className="self-start rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {saving ? "Booking..." : "Confirm booking"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
