import type { MetadataRoute } from "next";

import { apiFetch } from "@/lib/api-client";
import { getSiteUrl } from "@/lib/site-url";
import { getSiteFeatures, hiddenPathPrefixes, isHiddenHref } from "@/lib/site-features";

type SitemapUrls = { entries: { loc: string; lastmod: string | null }[] };

// Only pages a logged-out crawler can actually read: /career-tracks is a
// redirect and /jobs requires login, so neither is listed.
const STATIC_PAGES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/courses", changeFrequency: "daily", priority: 0.9 },
  { path: "/classrooms", changeFrequency: "daily", priority: 0.9 },
  { path: "/learning-paths", changeFrequency: "weekly", priority: 0.8 },
  { path: "/certifications", changeFrequency: "weekly", priority: 0.8 },
  { path: "/mock-tests", changeFrequency: "weekly", priority: 0.8 },
  { path: "/blog", changeFrequency: "daily", priority: 0.8 },
  { path: "/events", changeFrequency: "weekly", priority: 0.7 },
  { path: "/community", changeFrequency: "weekly", priority: 0.6 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.6 },
  { path: "/about", changeFrequency: "monthly", priority: 0.4 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.4 },
  { path: "/talk-to-advisor", changeFrequency: "monthly", priority: 0.4 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.1 },
  { path: "/refund-policy", changeFrequency: "yearly", priority: 0.1 },
  { path: "/terms-of-service", changeFrequency: "yearly", priority: 0.1 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [{ entries: allEntries }, features] = await Promise.all([
    apiFetch<SitemapUrls>("/api/public/sitemap-urls"),
    getSiteFeatures(),
  ]);
  // Leave switched-off areas (Admin > Site features) out, so search engines
  // stop listing pages that are off (they 404, or redirect to /courses for
  // live training).
  const hidden = hiddenPathPrefixes(features);
  const entries = allEntries.filter(({ loc }) => !isHiddenHref(loc, hidden));

  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.filter(({ path }) => !isHiddenHref(path, hidden)).map(({ path, changeFrequency, priority }) => ({
    url: `${siteUrl}${path}`,
    changeFrequency,
    priority,
  }));

  // The backend lists every published item, including the practice-question
  // pages (/mock-tests/<slug>/practice/<domain>, P6-05, one per pack and exam
  // domain) and only learning paths that have published courses (P6-09).
  // Certification landing pages and their practice pages rank a little higher:
  // they're what people search for ("<exam code> practice test").
  const contentEntries: MetadataRoute.Sitemap = entries.map(({ loc, lastmod }) => ({
    url: `${siteUrl}${loc}`,
    lastModified: lastmod ?? undefined,
    changeFrequency: "weekly",
    priority: loc.startsWith("/mock-tests/") ? 0.7 : 0.6,
  }));

  return [...staticEntries, ...contentEntries];
}
