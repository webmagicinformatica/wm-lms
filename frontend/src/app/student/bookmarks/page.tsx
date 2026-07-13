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
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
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
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
          {bookmarks.map((bookmark) => (
            <li key={bookmark.lesson_id}>
              <Link
                href={`/courses/${bookmark.course_slug}/lessons/${bookmark.lesson_id}`}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-background/60"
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
