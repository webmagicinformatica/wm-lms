"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { ChevronLeftIcon, ChevronRightIcon, GoogleIcon, StarIcon } from "@/components/ui/icons";

type Review = {
  author_name: string | null;
  profile_photo_url: string | null;
  rating: number | null;
  text: string | null;
  relative_time_description: string | null;
};

const AUTO_ADVANCE_MS = 6000;
const STACK_DEPTH = 3;
// Fixed so every card in the stack -- front and back alike -- is the same
// height; back cards render no text, so without a shared height they'd be
// much shorter than the front card and nothing would peek out behind it.
const CARD_HEIGHT = 260;

function ReviewCard({ review, isFront }: { review: Review; isFront: boolean }) {
  return (
    <div
      className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-md"
      style={{ height: `${CARD_HEIGHT}px` }}
    >
      <div className="flex items-center gap-3">
        {review.profile_photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={review.profile_photo_url}
            alt=""
            className="h-9 w-9 shrink-0 rounded-full"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-accent">
            {(review.author_name ?? "G").charAt(0).toUpperCase()}
          </span>
        )}
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-semibold text-foreground">
            {review.author_name ?? "Google user"}
          </span>
          <span className="text-xs text-muted">{review.relative_time_description ?? ""}</span>
        </div>
      </div>
      <div className="flex gap-0.5 text-accent">
        {Array.from({ length: 5 }).map((_, s) => (
          <StarIcon key={s} className={`h-4 w-4 ${s < Math.round(review.rating ?? 0) ? "" : "opacity-20"}`} />
        ))}
      </div>
      {isFront && review.text && (
        <p className="line-clamp-6 text-sm text-foreground">&ldquo;{review.text}&rdquo;</p>
      )}
    </div>
  );
}

export function ReviewCarousel({
  items,
  profileUrl,
  className = "",
}: {
  items: Review[];
  profileUrl: string | null;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [items.length, paused]);

  if (items.length === 0) return null;

  const visible = Array.from({ length: Math.min(STACK_DEPTH, items.length) }, (_, offset) => ({
    review: items[(index + offset) % items.length],
    offset,
  }));

  const goTo = (i: number) => setIndex(((i % items.length) + items.length) % items.length);

  const stack = (
    <div className="relative" style={{ height: `${CARD_HEIGHT + (visible.length - 1) * 16}px` }}>
      {visible
        .slice()
        .reverse()
        .map(({ review, offset }) => {
          const rotation = offset === 0 ? 0 : offset % 2 === 0 ? -2.5 : 2.5;
          return (
            <div
              key={`${index}-${offset}`}
              className="absolute inset-x-0 top-0 transition-transform duration-500"
              style={{
                top: `${offset * 16}px`,
                left: `${offset * 8}px`,
                right: `${offset * 8}px`,
                zIndex: visible.length - offset,
                transform: `rotate(${rotation}deg)`,
              }}
            >
              <ReviewCard review={review} isFront={offset === 0} />
            </div>
          );
        })}
    </div>
  );

  return (
    <div
      className={`flex h-full flex-col ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GoogleIcon className="h-5 w-5" />
          <span className="text-sm font-semibold text-foreground">Reviews from Google</span>
        </div>
        {items.length > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous review"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted transition-colors hover:bg-surface hover:text-foreground"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next review"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted transition-colors hover:bg-surface hover:text-foreground"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-center">
        {profileUrl ? (
          <Link
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="See all our reviews on Google"
            className="block transition-opacity hover:opacity-90"
          >
            {stack}
          </Link>
        ) : (
          stack
        )}
      </div>

      {items.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show review ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-5 bg-accent" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>
      )}

      {profileUrl && (
        <Link
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 block text-center text-xs font-medium text-accent hover:underline"
        >
          See all our reviews on Google &rarr;
        </Link>
      )}
    </div>
  );
}
