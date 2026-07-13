import Link from "next/link";

import { Event } from "@/lib/types";
import { BroadcastIcon, CalendarIcon, ClockIcon } from "@/components/ui/icons";

const MAX_EVENTS = 3;

function eventHref(event: Event): string {
  if (event.classroom) return `/classrooms/${event.classroom.slug}`;
  return `/events/${event.id}`;
}

function EventRow({ event }: { event: Event }) {
  const date = new Date(event.starts_at);
  const isDemo = event.type === "DEMO_LECTURE";

  return (
    <Link
      href={eventHref(event)}
      className="group flex items-center gap-4 rounded-xl border border-border bg-background p-4 transition-colors hover:border-accent"
    >
      <div className="flex w-14 shrink-0 flex-col items-center rounded-lg border border-border bg-surface py-1.5 text-center">
        <span className="text-[10px] font-bold uppercase tracking-wide text-accent">
          {date.toLocaleDateString(undefined, { month: "short" })}
        </span>
        <span className="text-lg font-bold leading-none text-foreground">{date.getDate()}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span
            className={`flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              isDemo ? "bg-accent/10 text-accent" : "bg-foreground/5 text-muted"
            }`}
          >
            <BroadcastIcon className="h-3 w-3" />
            {isDemo ? "Demo Lecture" : "New Batch"}
          </span>
          {event.classroom && (
            <span className="truncate text-[10px] font-medium text-muted">{event.classroom.title}</span>
          )}
        </div>
        <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-accent">
          {event.title}
        </h3>
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <ClockIcon className="h-3.5 w-3.5" />
          {date.toLocaleDateString(undefined, { weekday: "long" })} &middot;{" "}
          {date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        </span>
      </div>

      <span className="shrink-0 text-sm font-semibold text-accent opacity-0 transition-opacity group-hover:opacity-100">
        &rarr;
      </span>
    </Link>
  );
}

export function UpcomingEventsPanel({ events, className = "" }: { events: Event[]; className?: string }) {
  if (events.length === 0) return null;
  const visible = events.slice(0, MAX_EVENTS);

  return (
    <div className={`flex h-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-sm ${className}`}>
      <div className="mb-3 flex items-center gap-2">
        <CalendarIcon className="h-5 w-5 text-accent" />
        <span className="text-sm font-semibold text-foreground">Upcoming Live Sessions</span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-3">
        {visible.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </div>

      <Link
        href="/events"
        className="mt-3 block text-center text-xs font-medium text-accent hover:underline"
      >
        View all events &rarr;
      </Link>
    </div>
  );
}
