import "server-only";

import { cache } from "react";

import { apiFetch } from "@/lib/api-client";
import { YOUTUBE_SUBSCRIBE_URL, youtubeHref } from "@/lib/youtube";

/**
 * Trust claims and the brand instructor profile (P5-01..P5-03), from
 * Admin > Settings > Website & SEO > Homepage (`GET /api/public/homepage-settings`,
 * backend models/homepage_settings.py). Every learner count, rating line,
 * alumni strip, testimonials block and course "Instructor" on the site reads
 * this one record, so they can never disagree. Nothing here is hardcoded in
 * pages any more.
 */
export type HomepageSettings = {
  id: string;
  learner_count: string;
  show_rating: boolean;
  rating_value: string;
  rating_count: string;
  rating_source: string;
  show_alumni: boolean;
  alumni_heading: string;
  alumni_logos: string[];
  show_testimonials: boolean;
  testimonials_heading: string;
  instructor_name: string;
  instructor_bio: string;
  instructor_logo_url: string;
  instructor_youtube_url: string;
  available_alumni_logos: string[];
};

/** Same values as the backend defaults; used only if the API is unreachable. */
export const DEFAULT_HOMEPAGE_SETTINGS: HomepageSettings = {
  id: "",
  learner_count: "10K+",
  show_rating: true,
  rating_value: "4.8",
  rating_count: "230+",
  rating_source: "Google reviews",
  show_alumni: true,
  alumni_heading: "Our alumni work at",
  alumni_logos: ["aws", "microsoft", "ibm", "accenture", "jpmorgan"],
  show_testimonials: true,
  testimonials_heading: "What learners say",
  instructor_name: "WebMagic Informatica team",
  instructor_bio:
    "Cloud, DevOps and AI engineers who build and run production systems, and turn that experience into short, hands-on courses and labs.",
  instructor_logo_url: "",
  instructor_youtube_url: "",
  available_alumni_logos: ["aws", "microsoft", "ibm", "accenture", "jpmorgan"],
};

/** Fetched once per request (React cache), like getSiteFeatures. */
export const getHomepageSettings = cache(async (): Promise<HomepageSettings> => {
  try {
    return await apiFetch<HomepageSettings>("/api/public/homepage-settings");
  } catch {
    return DEFAULT_HOMEPAGE_SETTINGS;
  }
});

/** The rating line is shown only when it's switched on and filled in. */
export function hasRating(s: HomepageSettings): boolean {
  return s.show_rating && Boolean(s.rating_value && s.rating_count);
}

/**
 * Fill the {learners} and {rating} placeholders an admin can use in free
 * text (footer stats). Older stored values such as "10K+ Learners" are
 * rewritten to the placeholder by the P5 migration; this also catches a
 * plain "<number> learners" typed later, so the count can't drift.
 */
export function fillTrustTokens(text: string, s: HomepageSettings): string {
  return text
    .replace(/\{learners\}/g, s.learner_count)
    .replace(/\{rating\}/g, s.rating_value)
    .replace(/^\s*[\d.,]+\s*[kKmM]?\+?(?=\s+(learners|students)\b)/i, s.learner_count);
}

/** Where the instructor card's YouTube link goes: the admin's link, or the
 * site's channel through /yt so the click is counted. */
export function instructorYoutubeHref(s: HomepageSettings, placement: string): { href: string; counted: boolean } {
  const custom = s.instructor_youtube_url.trim();
  if (custom && custom !== YOUTUBE_SUBSCRIBE_URL) return { href: custom, counted: false };
  return { href: youtubeHref(placement), counted: true };
}
