import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { BookmarkedLesson } from "@/lib/types";
import { formatDuration, formatRelativeDate } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { BookmarkIcon, ClockIcon } from "@/components/ui/icons";
import { HubTabs, LEARNING_TABS } from "@/components/student/hub-tabs";

export default async function BookmarksPage() {
  await requireRole("ADMIN", "STUDENT");

  const bookmarks = await apiFetch<BookmarkedLesson[]>("/api/student/bookmarks");

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={LEARNING_TABS} label="My learning" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Bookmarks</h1>
        <p className="mt-1 text-sm text-muted">
          Lessons you&apos;ve saved to come back to later
          {bookmarks.length > 0 ? ` · ${bookmarks.length} saved` : ""}.
        </p>
      </div>

      {bookmarks.length === 0 ? (
        <EmptyState icon={<BookmarkIcon />} title="No bookmarks yet" action={{ href: "/student/my-courses", label: "Go to my courses" }}>
          Open a lesson and click <span className="font-medium text-foreground">Bookmark</span> to save it here.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {bookmarks.map((bookmark) => {
            const duration = bookmark.duration_seconds ? formatDuration(bookmark.duration_seconds) : null;
            return (
              <li key={bookmark.lesson_id}>
                <Link
                  href={`/courses/${bookmark.course_slug}/lessons/${bookmark.lesson_id}`}
                  className="flex h-full items-start gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-foreground"
                  >
                    <BookmarkIcon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-semibold leading-snug text-foreground">{bookmark.lesson_title}</span>
                    <span className="text-sm text-muted">
                      {bookmark.course_title}
                      {bookmark.section_title ? ` · ${bookmark.section_title}` : ""}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span>Saved {formatRelativeDate(bookmark.bookmarked_at).toLowerCase()}</span>
                      {duration && (
                        <span className="flex items-center gap-1">
                          <ClockIcon className="h-3.5 w-3.5" />
                          {duration}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
