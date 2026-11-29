/**
 * Old WordPress URLs (P5-06).
 *
 * The site ran on WordPress + LearnPress before this app. Google and old
 * links still send visitors to those addresses, which now 404 (the
 * `/location/<city>` training pages most of all). `proxy.ts` answers them
 * with a permanent (301) redirect to the closest live page, so visitors land
 * somewhere useful and search engines move the old ranking over.
 *
 * Only patterns that can't clash with a route of this app are listed. To add
 * one, check the top pages in the site_stats workflow output (paths that
 * aren't routes here are old URLs) and add a rule below plus a case to
 * docs/testing/p5-growth.md.
 */

type Rule = { pattern: RegExp; to: string | ((match: RegExpMatchArray) => string) };

/** Exact old pages (compared without a trailing slash, lower-case). */
const EXACT: Record<string, string> = {
  "/about-us": "/about",
  "/contact-us": "/contact",
  "/terms-and-conditions": "/terms-of-service",
  "/terms-conditions": "/terms-of-service",
  "/terms": "/terms-of-service",
  "/privacy": "/privacy-policy",
  "/refund": "/refund-policy",
  "/cancellation-refund-policy": "/refund-policy",
  "/all-courses": "/courses",
  "/lp-courses": "/courses",
  "/shop": "/courses",
  "/training": "/courses",
  "/trainings": "/courses",
  "/online-training": "/courses",
  "/certification": "/certifications",
  "/corporate-training": "/contact",
  "/my-account": "/student",
  "/lp-profile": "/student",
  "/profile": "/student",
  "/dashboard": "/student",
  "/checkout": "/courses",
  "/lp-checkout": "/courses",
  "/wp-login.php": "/login",
  "/wp-admin": "/login",
  "/feed": "/blog",
  "/home": "/",
  "/index.php": "/",
};

const RULES: Rule[] = [
  // City training pages: /location/aws-training-in-pune/ and the like.
  { pattern: /^\/location(\/|$)/, to: "/courses" },
  // LearnPress lessons and quizzes lived under the course: /courses/<slug>/lessons/<lesson-slug>/.
  // Our lesson/quiz pages use UUIDs, so an old (non-UUID) item goes to the course page.
  {
    pattern:
      /^\/courses\/([a-z0-9-]+)\/(lessons|quizzes|lesson|quiz)\/(?![0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$)[^/]+\/?$/,
    to: (m) => `/courses/${m[1]}`,
  },
  // LearnPress single course (singular) -> our course page with the same slug.
  { pattern: /^\/course\/([a-z0-9-]+)\/?$/, to: (m) => `/courses/${m[1]}` },
  // Anything else under /course/ (odd slugs, nested items) -> the catalogue.
  { pattern: /^\/course(\/|$)/, to: "/courses" },
  // LearnPress / WooCommerce listings and items.
  { pattern: /^\/(course-category|course-tag|lp-courses|product|product-category|training)(\/|$)/, to: "/courses" },
  { pattern: /^\/(lp-profile|profile|my-account)\//, to: "/student" },
  { pattern: /^\/(lp-checkout|checkout|cart-2)\//, to: "/courses" },
  // WordPress archives: categories, tags, authors, dated posts, feeds, paging.
  { pattern: /^\/(category|tag|author)(\/|$)/, to: "/blog" },
  { pattern: /^\/\d{4}\/\d{2}(\/|$)/, to: "/blog" },
  { pattern: /^\/(comments\/)?feed(\/|$)/, to: "/blog" },
  { pattern: /^\/page\/\d+\/?$/, to: "/" },
  { pattern: /^\/wp-admin(\/|$)/, to: "/login" },
];

/**
 * The live page an old WordPress path should go to, or null when the path
 * isn't a known old URL.
 */
export function legacyRedirectTarget(pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname).toLowerCase();
  } catch {
    path = pathname.toLowerCase();
  }
  const trimmed = path.length > 1 ? path.replace(/\/+$/, "") : path;
  if (EXACT[trimmed]) return EXACT[trimmed];
  for (const rule of RULES) {
    const match = path.match(rule.pattern);
    if (match) return typeof rule.to === "string" ? rule.to : rule.to(match);
  }
  return null;
}
