"use client";

import { useState } from "react";

import { submitLessonRatingAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { LessonRatingSummary } from "@/lib/types";

function Star({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-6 w-6 ${filled ? "fill-accent" : "fill-none"} stroke-accent`}
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z" />
    </svg>
  );
}

/**
 * "Rate this lesson" card beside the lesson text (Overview tab). A single
 * tap on a star saves the rating (no submit step, so it costs the student
 * one click); after that an optional comment box can be opened. Lesson
 * ratings also roll up into the course's rating on the catalog.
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
    <div className="flex flex-col gap-2.5 rounded-[14px] border border-border bg-surface p-4">
      <h2 className="text-sm font-semibold text-foreground">{myRating > 0 ? "Your rating" : "Rate this lesson"}</h2>
      <div role="radiogroup" aria-label="Your rating" className="flex gap-1" onMouseLeave={() => setHoverRating(0)}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={myRating === value}
            aria-label={`${value} star${value === 1 ? "" : "s"}`}
            onMouseEnter={() => setHoverRating(value)}
            onClick={() => pick(value)}
            disabled={status === "saving"}
            className="flex h-10 w-10 items-center justify-center rounded-lg disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Star filled={value <= displayRating} />
          </button>
        ))}
      </div>
      <p className="text-xs text-muted" aria-live="polite">
        {status === "saved" ? (
          <span className="text-success">Saved. Thank you!</span>
        ) : status === "error" ? (
          <span className="text-danger">Couldn&apos;t save. Try again.</span>
        ) : summary.count > 0 && summary.average !== null ? (
          `${summary.average.toFixed(1)} average · ${summary.count} rating${summary.count === 1 ? "" : "s"}`
        ) : (
          "No ratings yet"
        )}
      </p>
      {myRating > 0 && !commentOpen && (
        <button
          type="button"
          onClick={() => setCommentOpen(true)}
          className="self-start text-xs font-semibold text-accent hover:text-accent-hover"
        >
          {feedback ? "Edit comment" : "Add a comment"}
        </button>
      )}

      {commentOpen && (
        <div className="flex flex-col gap-2">
          <label className="sr-only" htmlFor={`lesson-feedback-${lessonId}`}>
            Comment on this lesson (optional)
          </label>
          <textarea
            id={`lesson-feedback-${lessonId}`}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="What worked, or what was unclear? (optional)"
            rows={3}
            className="min-w-0 rounded-[10px] border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            onClick={() => save(myRating, feedback).then(() => setCommentOpen(false))}
            disabled={status === "saving"}
            className="inline-flex min-h-10 items-center self-start rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {status === "saving" ? "Saving…" : "Send"}
          </button>
        </div>
      )}
    </div>
  );
}
