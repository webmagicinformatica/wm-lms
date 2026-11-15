import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { BookmarkedLesson } from "@/lib/types";
import { formatDuration } from "@/lib/format";
import { BookmarkIcon, ClockIcon } from "@/components/ui/icons";

export default async function BookmarksPage() {
  await requireRole("ADMIN", "STUDENT");

  const bookmarks = await apiFetch<BookmarkedLesson[]>("/api/student/bookmarks");

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-xl font-semibold">Bookmarks</h1>
        <p className="text-sm text-muted">Lessons you&apos;ve saved to come back to later.</p>
      </div>

      {bookmarks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-surface py-16 text-center">
          <BookmarkIcon className="h-8 w-8 text-muted" />
          <p className="text-sm text-muted">
            No bookmarks yet. Open a lesson and click{" "}
            <span className="font-medium text-foreground">Bookmark</span> to save it here.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {bookmarks.map((bookmark) => (
            <li key={bookmark.lesson_id}>
              <Link
                href={`/courses/${bookmark.course_slug}/lessons/${bookmark.lesson_id}`}
                className="flex h-full items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-sm transition-colors hover:border-accent"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="min-w-0 truncate font-medium text-foreground">{bookmark.lesson_title}</span>
                  <span className="text-xs text-muted">
                    {bookmark.course_title}
                    {bookmark.section_title ? ` · ${bookmark.section_title}` : ""}
                  </span>
                </div>
                {bookmark.duration_seconds ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {formatDuration(bookmark.duration_seconds)}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
