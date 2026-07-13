import { apiFetch } from "@/lib/api-client";
import { ReviewCarousel } from "@/components/reviews/review-carousel";

type Review = {
  author_name: string | null;
  profile_photo_url: string | null;
  rating: number | null;
  text: string | null;
  relative_time_description: string | null;
};

type ReviewList = {
  items: Review[];
  profile_url: string | null;
};

/**
 * Live Google reviews, fetched server-side and handed to a client carousel
 * that auto-rotates with manual prev/next + dot controls. Reusable across
 * pages (homepage, course pages, etc) -- just drop it in with a className
 * for sizing. Renders nothing if there's nothing to show yet
 * (GOOGLE_PLACES_API_KEY not configured on the backend, or the monthly sync
 * hasn't run yet).
 */
export async function ReviewStack({
  limit = 3,
  minRating = 4,
  className = "",
}: {
  limit?: number;
  minRating?: number;
  className?: string;
}) {
  const data = await apiFetch<ReviewList>(`/api/reviews?min_rating=${minRating}&limit=${limit}`).catch(
    () => ({ items: [], profile_url: null }) as ReviewList,
  );
  if (data.items.length === 0) return null;

  return <ReviewCarousel items={data.items} profileUrl={data.profile_url} className={className} />;
}
