import Link from "next/link";

import { BookmarkIcon, CalendarIcon } from "@/components/ui/icons";
import { lessonHref } from "@/lib/student";
import type { BookmarkedLesson, Event } from "@/lib/types";

import { CARD, FOCUS, ICON_TILE, SeeAllLink } from "./ui";

/** A short list of bookmarked lessons. */
export function SavedLessons({ bookmarks }: { bookmarks: BookmarkedLesson[] }) {
  return (
    <section aria-labelledby="saved-heading" className={`${CARD} flex min-w-0 flex-col gap-3 p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="saved-heading" className="flex items-center gap-2.5 text-base font-semibold text-foreground">
          <span className={`${ICON_TILE} h-8 w-8 bg-background text-muted ring-1 ring-border`}>
            <BookmarkIcon className="h-4 w-4" />
          </span>
          Saved lessons
        </h2>
        {bookmarks.length > 0 && <SeeAllLink href="/student/bookmarks">All</SeeAllLink>}
      </div>
      {bookmarks.length === 0 ? (
        <p className="text-sm text-muted">Bookmark a lesson from the player to find it here.</p>
      ) : (
        <ul className="flex flex-col">
          {bookmarks.slice(0, 3).map((bookmark) => (
            <li key={`${bookmark.course_slug}-${bookmark.lesson_id}`} className="border-t border-border first:border-t-0">
              <Link
                href={lessonHref(bookmark.course_slug, bookmark.lesson_id)}
                className={`flex flex-col gap-0.5 rounded-sm py-2.5 hover:text-foreground ${FOCUS}`}
              >
                <span className="truncate text-sm font-medium text-foreground">{bookmark.lesson_title}</span>
                <span className="truncate text-xs text-muted">
                  {bookmark.course_title}
                  {bookmark.section_title ? ` · ${bookmark.section_title}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Upcoming live sessions. Rendered only while live training is switched on. */
export function LiveSessions({ events, timeZone }: { events: Event[]; timeZone: string }) {
  return (
    <section aria-labelledby="live-heading" className={`${CARD} flex min-w-0 flex-col gap-3 p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="live-heading" className="flex items-center gap-2.5 text-base font-semibold text-foreground">
          <span className={`${ICON_TILE} h-8 w-8 bg-background text-muted ring-1 ring-border`}>
            <CalendarIcon className="h-4 w-4" />
          </span>
          Live sessions
        </h2>
        <SeeAllLink href="/events">All</SeeAllLink>
      </div>
      {events.length === 0 ? (
        <p className="text-sm text-muted">No live sessions scheduled right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {events.slice(0, 3).map((event) => {
            const start = new Date(event.starts_at);
            const mon = start.toLocaleDateString("en-IN", { month: "short", timeZone }).toUpperCase();
            const day = start.toLocaleDateString("en-IN", { day: "numeric", timeZone });
            const when = start.toLocaleString("en-IN", {
              weekday: "short",
              hour: "numeric",
              minute: "2-digit",
              timeZone,
              timeZoneName: "short",
            });
            return (
              <li key={event.id} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex w-12 shrink-0 flex-col items-center rounded-xl border border-border bg-background py-1.5"
                >
                  <span className="text-[11px] font-semibold text-muted">{mon}</span>
                  <span className="text-lg font-bold leading-tight text-foreground">{day}</span>
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <Link href={`/events/${event.id}`} className={`truncate rounded-sm text-sm font-semibold text-foreground hover:underline ${FOCUS}`}>
                    {event.title}
                  </Link>
                  <time dateTime={event.starts_at} className="text-xs text-muted">
                    {when}
                  </time>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
