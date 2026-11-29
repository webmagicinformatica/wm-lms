"use client";

import { useActionState, useId, useState } from "react";

import { saveCourseReviewAction, type CourseReviewFormState } from "@/app/courses/[slug]/review-actions";
import { RATING_LABELS, REVIEW_MAX_CHARS, type MyCourseReview } from "@/lib/course-reviews";
import { StarIcon, TrophyIcon } from "@/components/ui/icons";
import { courseShareText, WhatsAppShareButton } from "@/components/share/whatsapp-share";

const STATUS_COPY: Record<MyCourseReview["status"], { label: string; tone: string; text: string }> = {
  PENDING: {
    label: "Waiting for approval",
    tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    text: "Thanks! We check every review before it goes on the course page, usually within a day.",
  },
  APPROVED: {
    label: "Live on the course page",
    tone: "bg-success/10 text-success",
    text: "Thanks! Your review helps other learners decide.",
  },
  HIDDEN: {
    label: "Not shown",
    tone: "bg-foreground/10 text-muted",
    text: "This review isn't shown on the course page. You can edit it and send it again.",
  },
};

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  const labelId = useId();

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, (value || 0) + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(1, (value || 2) - 1));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span id={labelId} className="sr-only">
        Your rating
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex gap-1"
        onMouseLeave={() => setHover(0)}
        onKeyDown={onKeyDown}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n === 1 ? "" : "s"}: ${RATING_LABELS[n]}`}
            tabIndex={value === n || (value === 0 && n === 1) ? 0 : -1}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            className="flex h-11 w-11 items-center justify-center rounded-lg transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
          >
            <StarIcon
              className={`h-8 w-8 transition-colors ${n <= shown ? "text-amber-500" : "text-foreground/15"}`}
            />
          </button>
        ))}
      </div>
      <span className="min-w-20 text-sm font-medium text-foreground" aria-live="polite">
        {shown ? RATING_LABELS[shown] : <span className="text-muted">Tap a star</span>}
      </span>
    </div>
  );
}

/**
 * Shown on the course page once a learner has completed every lesson
 * (P5-09): a 1-5 star rating and an optional short review. Every review
 * waits for an admin's approval before it's public; editing sends it back.
 */
export function CourseReviewPrompt({
  courseId,
  slug,
  title,
  shareUrl,
  initial,
}: {
  courseId: string;
  slug: string;
  title: string;
  /** Absolute course URL, for the WhatsApp share after reviewing. */
  shareUrl: string;
  initial: MyCourseReview | null;
}) {
  const [state, formAction, pending] = useActionState<CourseReviewFormState, FormData>(
    saveCourseReviewAction.bind(null, courseId, slug),
    { status: "idle" },
  );
  const saved = state.status === "saved" ? state.review : initial;
  const [editing, setEditing] = useState(initial === null);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [text, setText] = useState(initial?.review ?? "");
  const textId = useId();

  // A successful save closes the form and shows the thank-you state
  // (adjusted during render when a new action result arrives).
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.status === "saved") setEditing(false);
  }

  if (!editing && saved) {
    const copy = STATUS_COPY[saved.status];
    return (
      <section
        id="rate-course"
        aria-label="Your rating of this course"
        className="flex scroll-mt-20 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Your rating</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${copy.tone}`}>{copy.label}</span>
        </div>
        <div className="flex flex-col gap-2">
          <span className="flex gap-0.5 text-amber-500" role="img" aria-label={`${saved.rating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <StarIcon key={n} className={`h-5 w-5 ${n <= saved.rating ? "" : "opacity-20"}`} />
            ))}
          </span>
          {saved.review && (
            <p className="whitespace-pre-line text-sm text-foreground [overflow-wrap:anywhere]">&ldquo;{saved.review}&rdquo;</p>
          )}
          <p className="text-sm text-muted">{copy.text}</p>
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-foreground">Know someone who&apos;d like it? Send them the course.</p>
          <div className="flex flex-wrap gap-2">
            <WhatsAppShareButton size="sm" text={courseShareText(title)} url={shareUrl} className="flex-1 sm:flex-none" />
            <button
              type="button"
              onClick={() => {
                setRating(saved.rating);
                setText(saved.review ?? "");
                setEditing(true);
              }}
              className="inline-flex min-h-9 flex-1 items-center justify-center whitespace-nowrap rounded-[10px] border border-border px-3 text-[13px] font-semibold text-foreground transition-colors hover:bg-background sm:flex-none"
            >
              Edit rating
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="rate-course"
      aria-labelledby="rate-course-heading"
      className="flex scroll-mt-20 flex-col gap-4 overflow-hidden rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/[0.08] via-surface to-surface p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
          <TrophyIcon className="h-5 w-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="rate-course-heading" className="text-base font-semibold text-foreground">
            {saved ? "Edit your rating" : "Rate this course"}
          </h2>
          <p className="text-sm text-muted">
            {saved
              ? "Your rating helps other learners choose, and tells us what to improve."
              : "You finished every lesson. How was it? Your rating helps other learners choose."}
          </p>
        </div>
      </div>

      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="rating" value={rating || ""} />
        <StarPicker value={rating} onChange={setRating} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={textId} className="text-sm font-medium text-foreground">
            A few words <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id={textId}
            name="review"
            rows={3}
            maxLength={REVIEW_MAX_CHARS}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What did you like? What could be better?"
            className="w-full resize-y rounded-[10px] border border-border bg-background px-3 py-2 text-base text-foreground outline-none placeholder:text-muted focus:border-accent sm:text-sm"
          />
          <span className="self-end text-xs tabular-nums text-muted">
            {text.length}/{REVIEW_MAX_CHARS}
          </span>
        </div>
        {state.status === "error" && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {state.message}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            Shown with your first name and last initial after a quick check.
          </p>
          <div className="flex gap-2">
            {saved && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] border border-border px-4 text-sm font-semibold text-foreground hover:bg-background sm:flex-none"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={pending || rating === 0}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] bg-accent px-5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50 sm:flex-none"
            >
              {pending ? "Saving..." : saved ? "Update review" : "Submit review"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
