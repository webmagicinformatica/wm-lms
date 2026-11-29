import Link from "next/link";

import { publicFetch } from "@/lib/public-fetch";
import { GoogleIcon, StarIcon } from "@/components/ui/icons";
import { HomepageSettings, hasRating } from "@/lib/homepage-settings";

type Review = {
  author_name: string | null;
  profile_photo_url: string | null;
  rating: number | null;
  text: string | null;
  relative_time_description: string | null;
};

export type ReviewList = { items: Review[]; profile_url: string | null };

/** Reviews for the grid (4+ stars, with text). Empty when testimonials are
 * off or none are synced, so callers can tell whether the block renders. */
export async function getReviewGridData(settings: HomepageSettings): Promise<ReviewList> {
  if (!settings.show_testimonials) return { items: [], profile_url: null };
  const data = await publicFetch<ReviewList>("/api/reviews?min_rating=4&limit=3").catch(
    () => ({ items: [], profile_url: null }) as ReviewList,
  );
  return { ...data, items: data.items.filter((r) => r.text) };
}

function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="flex gap-0.5 text-amber-500">
      {Array.from({ length: 5 }).map((_, i) => (
        <StarIcon key={i} className={`${className} ${i < Math.round(value) ? "" : "opacity-20"}`} />
      ))}
    </span>
  );
}

/**
 * Up to three Google reviews side by side under a rating summary. Renders
 * nothing when no reviews are synced yet, or when testimonials are switched
 * off. Heading and rating line come from Admin > Website & SEO > Homepage.
 */
export async function ReviewGrid({ settings, data: prefetched }: { settings: HomepageSettings; data?: ReviewList }) {
  const data = prefetched ?? (await getReviewGridData(settings));
  const reviews = data.items;
  if (!settings.show_testimonials || reviews.length === 0) return null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{settings.testimonials_heading}</h2>
        {hasRating(settings) && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted">
            {/google/i.test(settings.rating_source) && <GoogleIcon className="h-4 w-4" />}
            <span className="font-semibold text-foreground">{settings.rating_value}</span>
            <Stars value={Number(settings.rating_value)} />
            <span>
              from {settings.rating_count} {settings.rating_source}
            </span>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {reviews.map((review, i) => (
          <figure key={i} className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
            <Stars value={review.rating ?? 5} />
            <blockquote className="line-clamp-6 flex-1 text-sm leading-relaxed text-foreground">
              &ldquo;{review.text}&rdquo;
            </blockquote>
            <figcaption className="flex items-center gap-3">
              {review.profile_photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={review.profile_photo_url} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground/10 text-xs font-semibold text-foreground">
                  {(review.author_name ?? "G").charAt(0).toUpperCase()}
                </span>
              )}
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-medium text-foreground">{review.author_name ?? "Google user"}</span>
                {review.relative_time_description && (
                  <span className="text-xs text-muted">{review.relative_time_description}</span>
                )}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      {data.profile_url && (
        <Link href={data.profile_url} target="_blank" rel="noopener noreferrer" className="self-center text-sm font-medium text-muted hover:text-foreground">
          Read all reviews on Google &rarr;
        </Link>
      )}
    </div>
  );
}
