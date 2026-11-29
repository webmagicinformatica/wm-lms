/** Course reviews (P5-09), backend/app/api/routes/course_reviews.py. */

export type CourseReviewStatus = "PENDING" | "APPROVED" | "HIDDEN";

/** `GET /api/catalog/courses/{slug}/reviews`: approved reviews only. */
export type PublicCourseReviews = {
  average: number | null;
  count: number;
  /** Approved reviews per star: index 0 = 1 star ... index 4 = 5 stars. */
  distribution: number[];
  items: { id: string; rating: number; review: string | null; author: string; created_at: string }[];
};

export type MyCourseReview = {
  id: string;
  rating: number;
  review: string | null;
  status: CourseReviewStatus;
  updated_at: string;
};

/** `GET /api/student/courses/{course_id}/review`. */
export type MyCourseReviewState = { eligible: boolean; review: MyCourseReview | null };

/** `GET /api/admin/course-reviews`. */
export type AdminCourseReviewPage = {
  items: {
    id: string;
    rating: number;
    review: string | null;
    status: CourseReviewStatus;
    created_at: string;
    updated_at: string;
    moderated_at: string | null;
    course_id: string;
    course_title: string;
    course_slug: string;
    user_id: string;
    user_name: string;
    user_email: string;
    /** What the course page shows: first name + last initial. */
    public_author: string;
  }[];
  total: number;
  page: number;
  page_size: number;
  pending_count: number;
};

export const REVIEW_MAX_CHARS = 1000;

export const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
