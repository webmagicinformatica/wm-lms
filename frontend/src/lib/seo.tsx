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
  // plainText turns every tag into a space, so "<strong>VNets</strong>," would
  // read "VNets ,": close the gap before punctuation.
  return plainText(html).replace(/\s+([,.;:!?)])/g, "$1");
}

/** Words whose full stop doesn't end a sentence ("e.g.", "vs.", "Dr."). */
const NOT_SENTENCE_END = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|approx|incl|Dr|Mr|Mrs|Ms|No|\d{1,2})$/i;

/** Shortens plain text to `max` characters for a description (SEO-03):
 * ends at the last full sentence that fits when that keeps at least half the
 * room, otherwise at the last whole word with an ellipsis -- never mid-word.
 * A full stop counts only when whitespace and a capital letter or digit (or
 * the end of the text) follow it, and not after "e.g."/"vs."/a list number,
 * so "3.5", "example.com" and "e.g. Python" are not sentence ends. */
export function shortenDescription(text: string, max: number = MAX_DESCRIPTION_LENGTH): string {
  if (text.length <= max) return text;
  let sentenceEnd = -1;
  for (const m of text.matchAll(/[.!?](?=\s+[\p{Lu}\d"“(]|\s*$)/gu)) {
    const end = m.index + 1;
    if (end > max) break;
    if (m[0] === "." && NOT_SENTENCE_END.test(text.slice(0, m.index))) continue;
    sentenceEnd = end;
  }
  if (sentenceEnd >= max / 2) return text.slice(0, sentenceEnd);
  const room = text.slice(0, max - 1);
  // A space right after the cut means the word fits whole.
  const space = text[max - 1] === " " ? max - 1 : room.lastIndexOf(" ");
  const cut = space >= max / 2 ? room.slice(0, space) : room;
  // Drop trailing separators, and half an emoji (a lone high surrogate).
  return `${cut.trimEnd().replace(/[\s,;:(–—-]+$/, "").replace(/[\uD800-\uDBFF]$/, "")}…`;
}

export function toMetaDescription(
  html: string | null | undefined,
  fallback: string = DEFAULT_DESCRIPTION,
): string {
  const text = stripHtml(html);
  if (!text) return fallback;
  return shortenDescription(text);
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

/** ISO 8601 duration ("PT12H30M") for schema.org `courseWorkload`; null
 * when the course has no length yet. Rounded to whole minutes. */
export function isoDuration(seconds: number | null | undefined): string | null {
  if (!seconds || seconds < 60) return null;
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}`;
}

/** JSON-LD for schema.org/Course (SEO-02). Google retired its Course info
 * rich result in 2025, but Bing and AI search still read this markup, so it
 * carries what a learner would want: the full description (not shortened),
 * the image, the language, whether it is free, and that it is an online,
 * self-paced course of a given length (`courseWorkload`). */
export function courseJsonLd(
  siteUrl: string,
  course: {
    title: string;
    description: string | null;
    slug: string;
    price: string | number;
    currency?: string | null;
    total_duration_seconds?: number | null;
  },
) {
  const url = `${siteUrl}/courses/${course.slug}`;
  const workload = isoDuration(course.total_duration_seconds);
  const free = Number(course.price) === 0;
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: stripHtml(course.description) || course.title,
    url,
    // The generated preview (opengraph-image.tsx), the same image link
    // previews use; the thumbnail itself has no title on it.
    image: `${url}/opengraph-image`,
    inLanguage: "en",
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      sameAs: siteUrl,
    },
    offers: {
      "@type": "Offer",
      category: free ? "Free" : "Paid",
      price: String(course.price),
      priceCurrency: course.currency || "INR",
      url,
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Online",
      // Self-paced: no schedule, only how long the course takes.
      ...(workload ? { courseWorkload: workload } : {}),
    },
  };
}

/** JSON-LD for schema.org/BreadcrumbList (SEO-04): the trail search engines
 * may show instead of the bare URL. `path` is site-relative. */
export function breadcrumbJsonLd(siteUrl: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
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

/** Crawl-waste pages kept out of crawlers' way whatever the admin's robots text
 * says (TR-05). Lesson and lab pages send logged-out crawlers to
 * /login?next=…, so without this they load the login page thousands of times
 * a day. Only these two: learner pages (/student, /cart, …) stay crawlable so
 * search engines can read their `noindex` (see models/seo_settings.py). */
export const ALWAYS_DISALLOW = ["/login", "/signup"];

/** Adds the ALWAYS_DISALLOW lines a group doesn't have yet to every
 * `User-agent` group (a crawler with its own group ignores `*`), placed after
 * the group's last `User-agent` line so shared groups stay whole. With no
 * groups at all, a `User-agent: *` group is added at the top. */
export function withPrivateDisallows(robotsTxt: string): string {
  const lines = robotsTxt.split("\n");
  const isAgent = (l: string) => /^\s*user-agent\s*:/i.test(l);
  const disallowRe = (path: string) =>
    new RegExp(`^\\s*disallow\\s*:\\s*${path.replace(/\//g, "\\/")}\\s*$`, "i");
  const starts = lines.flatMap((l, i) => (isAgent(l) && (i === 0 || !isAgent(lines[i - 1])) ? [i] : []));
  if (starts.length === 0) {
    return [`User-agent: *`, ...ALWAYS_DISALLOW.map((p) => `Disallow: ${p}`), "", ...lines].join("\n").trim();
  }
  const out: string[] = [];
  starts.forEach((start, g) => {
    const end = g + 1 < starts.length ? starts[g + 1] : lines.length;
    if (g === 0) out.push(...lines.slice(0, start));
    let lastAgent = start;
    while (lastAgent + 1 < end && isAgent(lines[lastAgent + 1])) lastAgent++;
    const body = lines.slice(lastAgent + 1, end);
    const missing = ALWAYS_DISALLOW.filter((p) => !body.some((l) => disallowRe(p).test(l))).map((p) => `Disallow: ${p}`);
    out.push(...lines.slice(start, lastAgent + 1), ...missing, ...body);
  });
  return out.join("\n");
}

/** robots.txt from Admin → Website & SEO with the private pages added
 * (TR-05), plus the sitemap's address when the admin text doesn't list one
 * (SEO-01), so crawlers always find sitemap.xml. */
export function robotsWithSitemap(robotsTxt: string, siteUrl: string): string {
  const text = withPrivateDisallows(robotsTxt.trim()).trim();
  if (/^\s*sitemap\s*:/im.test(text)) return `${text}\n`;
  const line = `Sitemap: ${siteUrl}/sitemap.xml\n`;
  return text ? `${text}\n\n${line}` : line;
}

/** An exam prep course by its title: "… Exam Prep", "AWS Certified …", "(AZ-104)", "(SAA-C03)". */
const EXAM_COURSE = /exam prep|certified|\b[A-Z]{2,4}-[A-Z]?\d{2,3}\b/i;

/** Search title and description for a learning path page (SEO-22). The path's
 * own title stays the heading and the name on cards ("Microsoft Azure"); search
 * engines get the words people search: "<topic> learning path" for a technology
 * path, or "<topic> certification path" when at least 60% of its live courses
 * are exam courses (SEO-25; the topic's leader course owns "<topic> course"), "<role> career path"
 * for a job path. A short description gets the course
 * count and the first course (the topic's leader, SEO-08), so no two path
 * snippets read alike. */
export function learningPathSeo(path: {
  title: string;
  kind: string;
  description: string | null;
  courses: { title: string; coming_soon?: boolean | null }[];
}): { title: string; description: string } {
  const live = path.courses.filter((c) => !c.coming_soon);
  // SEO-25: a topic path made mostly of exam courses (AWS, Azure, Google Cloud,
  // Kubernetes) answers "<topic> certification" searches, which are far more
  // common than "<topic> learning path"; the leader course keeps "<topic> course".
  const exams = live.filter((c) => EXAM_COURSE.test(c.title)).length;
  const title =
    path.kind === "CAREER_TRACK"
      ? `${path.title} Career Path`
      : live.length >= 3 && exams / live.length >= 0.6
        ? `${path.title} Certification Path`
        : `${path.title} Learning Path`;
  const base = stripHtml(path.description);
  let description = base;
  if (base.length < 120 && live.length >= 2) {
    const sentence = `${live.length} courses in order, starting with ${live[0].title}, with hands-on labs.`;
    const joined = base ? `${/[.!?]$/.test(base) ? base : `${base}.`} ${sentence}` : sentence;
    // Only when it still fits: cutting it would drop the very sentence added.
    if (joined.length <= MAX_DESCRIPTION_LENGTH) description = joined;
  }
  return { title, description: shortenDescription(description || DEFAULT_DESCRIPTION) };
}
