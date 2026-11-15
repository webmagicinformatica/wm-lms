"use client";

import { useState } from "react";

import { submitLessonRatingAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { LessonRatingSummary } from "@/lib/types";
import { StarIcon } from "@/components/ui/icons";

/**
 * One-line "Rate this lesson" row under the lesson. A single tap on a star
 * saves the rating (no submit step, so it costs the student one click);
 * after that an optional comment box can be opened. Lesson ratings also
 * roll up into the course's rating on the catalog, so this stays visible
 * on every lesson rather than only after completion.
 */
export function LessonRatingWidget({
  lessonId,
  courseId,
  summary,
}: {
  lessonId: string;
  courseId: string;
  summary: LessonRatingSummary;
}) {
  const [myRating, setMyRating] = useState(summary.my_rating?.rating ?? 0);
  const [feedback, setFeedback] = useState(summary.my_rating?.feedback ?? "");
  const [hoverRating, setHoverRating] = useState(0);
  const [commentOpen, setCommentOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const displayRating = hoverRating || myRating;

  async function save(rating: number, comment: string) {
    setStatus("saving");
    try {
      await submitLessonRatingAction(lessonId, courseId, rating, comment.trim() || null);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  function pick(value: number) {
    setMyRating(value);
    void save(value, feedback);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-sm font-medium text-foreground">
          {myRating > 0 ? "Your rating" : "Rate this lesson"}
        </span>
        <div className="flex items-center" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              aria-label={`Rate ${value} star${value === 1 ? "" : "s"}`}
              aria-pressed={myRating === value}
              onMouseEnter={() => setHoverRating(value)}
              onFocus={() => setHoverRating(value)}
              onBlur={() => setHoverRating(0)}
              onClick={() => pick(value)}
              disabled={status === "saving"}
              className="rounded p-1 disabled:opacity-60"
            >
              <StarIcon
                className={`h-6 w-6 transition-colors ${value <= displayRating ? "text-accent" : "text-border"}`}
              />
            </button>
          ))}
        </div>
        {status === "saved" && <span className="text-xs text-emerald-600 dark:text-emerald-400">Saved. Thank you!</span>}
        {status === "error" && <span className="text-xs text-red-600">Couldn&apos;t save. Try again.</span>}
        {myRating > 0 && !commentOpen && (
          <button
            type="button"
            onClick={() => setCommentOpen(true)}
            className="text-xs font-medium text-accent hover:text-accent-hover sm:ml-auto"
          >
            {feedback ? "Edit comment" : "Add a comment"}
          </button>
        )}
      </div>

      {commentOpen && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <label className="sr-only" htmlFor={`lesson-feedback-${lessonId}`}>
            Comment on this lesson (optional)
          </label>
          <textarea
            id={`lesson-feedback-${lessonId}`}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="What worked, or what was unclear? (optional)"
            rows={2}
            className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => save(myRating, feedback).then(() => setCommentOpen(false))}
            disabled={status === "saving"}
            className="self-start rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {status === "saving" ? "Saving…" : "Send"}
          </button>
        </div>
      )}
    </div>
  );
}
