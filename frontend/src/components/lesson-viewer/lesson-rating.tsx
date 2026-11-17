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

const MIN_WORDS = 3;
const MIN_CHARS = 15;

/** Quick client-side mirror of the server's length rules (the server also
 * rejects gibberish and explains why). */
function wordCount(text: string) {
  return text.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
}

/**
 * "Rate this lesson" card beside the lesson text (Overview tab). Picking
 * stars opens a short review box; the rating is only saved together with a
 * few words of written review, so a stray tap can't change a course's
 * rating. Lesson ratings also roll up into the course's rating on the
 * catalog.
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
  const saved = summary.my_rating;
  const [savedRating, setSavedRating] = useState(saved?.rating ?? 0);
  const [savedFeedback, setSavedFeedback] = useState(saved?.feedback ?? "");
  const [myRating, setMyRating] = useState(saved?.rating ?? 0);
  const [feedback, setFeedback] = useState(saved?.feedback ?? "");
  const [hoverRating, setHoverRating] = useState(0);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  const displayRating = hoverRating || myRating;
  const words = wordCount(feedback);
  const longEnough = words >= MIN_WORDS && feedback.trim().length >= MIN_CHARS;
  const showForm = editing || (myRating > 0 && savedRating === 0);

  function pick(value: number) {
    setMyRating(value);
    setEditing(true);
    setStatus("idle");
    setError("");
  }

  async function submit() {
    if (!longEnough || myRating === 0) return;
    setStatus("saving");
    setError("");
    const result = await submitLessonRatingAction(lessonId, courseId, myRating, feedback.trim());
    if (result.ok) {
      setSavedRating(result.rating.rating);
      setSavedFeedback(result.rating.feedback ?? "");
      setEditing(false);
      setStatus("saved");
    } else {
      setError(result.error);
      setStatus("idle");
    }
  }

  function cancel() {
    setMyRating(savedRating);
    setFeedback(savedFeedback);
    setEditing(false);
    setError("");
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-[14px] border border-border bg-surface p-4">
      <h2 className="text-sm font-semibold text-foreground">
        {savedRating > 0 && !editing ? "Your rating" : "Rate this lesson"}
      </h2>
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

      {showForm ? (
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-foreground" htmlFor={`lesson-feedback-${lessonId}`}>
            Tell us why, in a few words
          </label>
          <textarea
            id={`lesson-feedback-${lessonId}`}
            value={feedback}
            onChange={(e) => {
              setFeedback(e.target.value);
              setError("");
            }}
            placeholder="What worked well, or what was unclear?"
            rows={3}
            maxLength={1000}
            className="min-w-0 rounded-[10px] border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <p className="text-xs" aria-live="polite">
            {error ? (
              <span className="text-danger">{error}</span>
            ) : longEnough ? (
              <span className="text-success">Looks good.</span>
            ) : (
              <span className="text-muted">
                A short review is needed to submit a rating
                {words > 0 && words < MIN_WORDS ? ` (${MIN_WORDS - words} more word${MIN_WORDS - words === 1 ? "" : "s"})` : ""}.
              </span>
            )}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={submit}
              disabled={status === "saving" || !longEnough}
              className="inline-flex min-h-10 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {status === "saving" ? "Submitting…" : "Submit rating"}
            </button>
            <button type="button" onClick={cancel} className="text-xs font-semibold text-muted hover:text-foreground">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          {savedRating > 0 && savedFeedback && (
            <p className="text-sm text-foreground/80 [overflow-wrap:anywhere]">&ldquo;{savedFeedback}&rdquo;</p>
          )}
          <p className="text-xs text-muted" aria-live="polite">
            {status === "saved" ? (
              <span className="text-success">Saved. Thank you!</span>
            ) : summary.count > 0 && summary.average !== null ? (
              `${summary.average.toFixed(1)} average · ${summary.count} rating${summary.count === 1 ? "" : "s"}`
            ) : (
              "No ratings yet"
            )}
          </p>
          {savedRating > 0 && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="self-start text-xs font-semibold text-accent hover:text-accent-hover"
            >
              Edit your review
            </button>
          )}
        </>
      )}
    </div>
  );
}
