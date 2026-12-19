import type { Metadata } from "next";

import { plainText } from "@/lib/student-tracks";

const SITE_NAME = "WebMagic Informatica";
export const DEFAULT_DESCRIPTION =
  "Self-paced courses in Cloud, DevOps, and AI with hands-on labs, quizzes and certificates.";
/** Homepage title and description (P5-05): what is sold now -- self-paced
 * courses, certification mock tests and Premium. Also the root
 * layout's default title. */
export const HOME_TITLE = "Cloud, DevOps & AI Courses and Mock Tests | WebMagic Informatica";
export const HOME_DESCRIPTION =
  "Self-paced Cloud, DevOps and AI courses with hands-on labs, certification mock tests, and Premium tools for your CV, interviews and job search.";
const DEFAULT_OG_IMAGE = "/marketing/hero.png";
const MAX_DESCRIPTION_LENGTH = 160;

/** Strips HTML tags for use in <meta> descriptions (and other plain-text
 * views) -- same regex-based approach as estimateReadTime in read-time.ts,
 * fine for the cleaned rich text it runs on. Stored HTML escapes "&" and
 * friends (the backend's cleaner does), so plainText() also decodes them;
 * Next escapes the result again when it writes the meta tag. */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return plainText(html);
}

export function toMetaDescription(
  html: string | null | undefined,
  fallback: string = DEFAULT_DESCRIPTION,
): string {
  const text = stripHtml(html);
  if (!text) return fallback;
  if (text.length <= MAX_DESCRIPTION_LENGTH) return text;
  return `${text.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`;
}

/**
 * Builds title/description/canonical/OpenGraph/Twitter metadata for a page.
 * `path` and `image` may be relative (resolved against the root layout's
 * `metadataBase`) or already-absolute (e.g. an Azure Blob `thumbnail_url`) --
 * Next's Metadata API accepts either.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  type = "website",
}: {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  type?: "website" | "article";
}): Metadata {
  const desc = toMetaDescription(description);
  const ogImage = image || DEFAULT_OG_IMAGE;

  return {
    title,
    description: desc,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: desc,
      url: path,
      siteName: SITE_NAME,
      images: [{ url: ogImage }],
      type,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
      images: [ogImage],
    },
  };
}

/** JSON-LD for schema.org/Organization -- rendered once, site-wide, in the
 * root layout so search engines can attribute all pages to the same entity
 * (helps eligibility for a Knowledge Panel / sitelinks search box). No
 * dedicated site logo file exists in public/ yet (only partner-company
 * logos under marketing/logos/), so `logo` is omitted rather than pointing
 * at the wrong image -- add it here once a real brand logo is supplied. */
export function organizationJsonLd(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: siteUrl,
  };
}

export function courseJsonLd(
  siteUrl: string,
  course: {
    title: string;
    description: string | null;
    slug: string;
    price: string | number;
    currency?: string | null;
  },
) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: toMetaDescription(course.description, course.title),
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      sameAs: siteUrl,
    },
    url: `${siteUrl}/courses/${course.slug}`,
    offers: {
      "@type": "Offer",
      price: String(course.price),
      priceCurrency: course.currency || "INR",
      url: `${siteUrl}/courses/${course.slug}`,
    },
  };
}

export function blogPostingJsonLd(
  siteUrl: string,
  post: {
    title: string;
    excerpt: string | null;
    slug: string;
    author_name: string;
    created_at: string;
    thumbnail_url: string | null;
  },
) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: toMetaDescription(post.excerpt, post.title),
    author: { "@type": "Person", name: post.author_name },
    publisher: { "@type": "Organization", name: SITE_NAME },
    datePublished: post.created_at,
    url: `${siteUrl}/blog/${post.slug}`,
    ...(post.thumbnail_url ? { image: post.thumbnail_url } : {}),
  };
}

/** Renders a JSON-LD <script> tag from a structured-data object. `<` is
 * escaped so a stray "</script>" inside a title/description string (rare,
 * but these come from admin/instructor-authored text) can't prematurely
 * close the tag -- `<` is valid inside a JSON string and browsers
 * un-escape it identically when parsing the JSON. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
