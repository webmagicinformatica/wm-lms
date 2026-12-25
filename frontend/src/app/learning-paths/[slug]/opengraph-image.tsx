import { apiFetch } from "@/lib/api-client";
import { OG_SIZE, ogCard } from "@/lib/og-card";
import { LearningPathCatalogDetail } from "@/lib/types";

/** Link-preview image for a learning or career path; generateMetadata on the page points og:image here. */

export const alt = "Learning path on WebMagic Informatica";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const path = await apiFetch<LearningPathCatalogDetail>(`/api/catalog/learning-paths/${slug}`).catch(() => null);
  const courses = path?.courses ?? [];
  const labs = courses.reduce((n, c) => n + (c.lab_count ?? 0), 0);
  const facts = [
    courses.length > 0 ? `${courses.length} ${courses.length === 1 ? "course" : "courses"}` : null,
    labs > 0 ? `${labs} hands-on labs` : null,
    path?.kind === "CAREER_TRACK" ? "Job-ready roadmap" : "Beginner to certified",
    "Certificates",
  ].filter(Boolean) as string[];
  return ogCard({
    label: path?.kind === "CAREER_TRACK" ? "Career path" : "Learning path",
    title: path?.title ?? "WebMagic Informatica",
    facts,
    // A path without its own picture uses its first course's cover.
    pictureUrl: path?.thumbnail_url ?? courses.find((c) => c.thumbnail_url)?.thumbnail_url,
  });
}
