"use client";

import { useState } from "react";

import { setLessonBookmarkAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { BookmarkIcon } from "@/components/ui/icons";

export function LessonBookmarkToggle({
  lessonId,
  courseId,
  initialBookmarked,
}: {
  lessonId: string;
  courseId: string;
  initialBookmarked: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    const next = !bookmarked;
    setSaving(true);
    setBookmarked(next);
    try {
      await setLessonBookmarkAction(lessonId, courseId, next);
    } catch {
      setBookmarked(!next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={saving}
      aria-label={bookmarked ? "Remove bookmark" : "Bookmark this lesson"}
      className={`flex w-fit items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
        bookmarked
          ? "border-accent/30 bg-accent/10 text-accent"
          : "border-border text-foreground hover:bg-surface"
      }`}
    >
      <BookmarkIcon className="h-4 w-4" filled={bookmarked} />
      {bookmarked ? "Bookmarked" : "Bookmark"}
    </button>
  );
}
