import { publicFetch } from "@/lib/public-fetch";
import type { PublicCourseReviews } from "@/lib/course-reviews";
import { StarIcon } from "@/components/ui/icons";

/** Five stars filled to match `value` exactly (4.5 shows four and a half). */
export function StarRow({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  const rounded = Math.round(value * 10) / 10;
  return (
    <span className="flex shrink-0 gap-0.5 text-amber-500" aria-label={`${rounded} out of 5 stars`} role="img">
      {Array.from({ length: 5 }).map((_, i) => {
        const fill = Math.min(Math.max(value - i, 0), 1);
        return (
          <span key={i} className="relative inline-flex">
            <StarIcon className={`${className} opacity-20`} />
            {fill > 0 && (
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <StarIcon className={`${className} max-w-none shrink-0`} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

function when(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", month: "short", year: "numeric" });
}

/**
 * "Learner reviews" (P5-09): this course's own approved reviews with its
 * average and a per-star breakdown. Written by learners who finished every
 * lesson; an admin approves each one (Admin > Ratings & Reviews > Course
 * reviews). Renders nothing until the first review is approved.
 */
export async function CourseReviews({ slug }: { slug: string }) {
  const data = await publicFetch<PublicCourseReviews>(`/api/catalog/courses/${encodeURIComponent(slug)}/reviews`).catch(
    () => null,
  );
  if (!data || data.count === 0 || data.average === null) return null;
  const max = Math.max(...data.distribution, 1);

  return (
    <section id="reviews" aria-labelledby="course-reviews-heading" className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="course-reviews-heading" className="text-lg font-semibold text-foreground">
          Learner reviews
        </h2>
        <p className="text-xs text-muted">From learners who finished this course</p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-[auto_1fr] sm:gap-8 sm:p-5">
        <div className="flex items-center gap-4 sm:flex-col sm:items-start sm:justify-center sm:gap-1.5">
          <span className="text-4xl font-bold leading-none tracking-tight text-foreground">
            {data.average.toFixed(1)}
          </span>
          <div className="flex flex-col gap-1">
            <StarRow value={data.average} />
            <span className="text-xs text-muted">
              {data.count} review{data.count === 1 ? "" : "s"}
            </span>
          </div>
        </div>
        <ul className="flex flex-col gap-1.5" aria-label="Reviews by star rating">
          {[5, 4, 3, 2, 1].map((star) => {
            const n = data.distribution[star - 1] ?? 0;
            return (
              <li key={star} className="flex items-center gap-2 text-xs text-muted">
                <span className="w-10 shrink-0 tabular-nums">{star} star</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
                  <span
                    className="block h-full rounded-full bg-amber-500"
                    style={{ width: `${Math.round((n / max) * 100)}%` }}
                  />
                </span>
                <span className="w-6 shrink-0 text-right tabular-nums">{n}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {data.items.some((r) => r.review) && (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.items
            .filter((r) => r.review)
            .map((r) => (
              <li key={r.id}>
                <figure className="flex h-full flex-col gap-3 rounded-xl border border-border bg-surface p-4">
                  <StarRow value={r.rating} />
                  <blockquote className="flex-1 whitespace-pre-line text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">
                    &ldquo;{r.review}&rdquo;
                  </blockquote>
                  <figcaption className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold text-accent">
                      {r.author.charAt(0).toUpperCase()}
                    </span>
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="truncate text-sm font-medium text-foreground">{r.author}</span>
                      <span className="text-xs text-muted">Completed the course · {when(r.created_at)}</span>
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
