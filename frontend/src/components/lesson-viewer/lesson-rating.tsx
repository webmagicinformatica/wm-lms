"use client";

import { useState } from "react";

import { submitLessonRatingAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { LessonRatingSummary } from "@/lib/types";
import { StarIcon } from "@/components/ui/icons";

export function LessonRatingWidget({
  lessonId,
  courseId,
  summary,
  canRate,
}: {
  lessonId: string;
  courseId: string;
  summary: LessonRatingSummary;
  canRate: boolean;
}) {
  const [average, setAverage] = useState(summary.average);
  const [count, setCount] = useState(summary.count);
  const [myRating, setMyRating] = useState(summary.my_rating?.rating ?? 0);
  const [feedback, setFeedback] = useState(summary.my_rating?.feedback ?? "");
  const [hoverRating, setHoverRating] = useState(0);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const displayRating = hoverRating || myRating;

  async function handleSubmit() {
    if (myRating < 1) return;
    setStatus("saving");
    try {
      await submitLessonRatingAction(lessonId, courseId, myRating, feedback.trim() || null);
      setStatus("saved");
      // Optimistic local recompute: exact server-side average would need a
      // refetch, but this keeps the UI responsive without one for the
      // common case of a single student rating once.
      if (summary.my_rating === null) {
        const nextCount = count + 1;
        const nextAverage = ((average ?? 0) * count + myRating) / nextCount;
        setAverage(Math.round(nextAverage * 100) / 100);
        setCount(nextCount);
      } else {
        const prevRating = summary.my_rating.rating;
        const nextAverage = ((average ?? 0) * count - prevRating + myRating) / count;
        setAverage(Math.round(nextAverage * 100) / 100);
      }
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {count > 0 && (
        <span className="flex items-center gap-1 text-xs text-muted">
          <StarIcon className="h-3 w-3 text-accent" />
          {average?.toFixed(1)} ({count} rating{count === 1 ? "" : "s"})
        </span>
      )}

      {canRate ? (
        <>
          <div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`Rate ${value} star${value === 1 ? "" : "s"}`}
                onMouseEnter={() => setHoverRating(value)}
                onClick={() => setMyRating(value)}
                className="p-0.5"
              >
                <StarIcon
                  className={`h-7 w-7 transition-colors ${
                    value <= displayRating ? "text-accent" : "text-border"
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Write a quick feedback (optional)"
            rows={2}
            className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={myRating < 1 || status === "saving"}
              className="self-start rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {status === "saving" ? "Submitting..." : "Submit feedback"}
            </button>
            {status === "saved" && <span className="text-xs text-emerald-600">Thanks for your feedback!</span>}
            {status === "error" && <span className="text-xs text-red-600">Couldn&apos;t save. Try again.</span>}
          </div>
        </>
      ) : (
        count === 0 && <p className="text-xs text-muted">No ratings yet for this lesson.</p>
      )}
    </div>
  );
}
