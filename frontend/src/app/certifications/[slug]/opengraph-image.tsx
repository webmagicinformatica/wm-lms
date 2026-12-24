import { apiFetch } from "@/lib/api-client";
import { OG_SIZE, ogCard } from "@/lib/og-card";
import { CertificationCatalogDetail } from "@/lib/types";

/** Link-preview image for a certification page; generateMetadata on the page points og:image here. */

export const alt = "Certification prep on WebMagic Informatica";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cert = await apiFetch<CertificationCatalogDetail>(`/api/catalog/certifications/${slug}`).catch(() => null);
  const courses = cert?.courses ?? [];
  const facts = [
    cert?.exam_duration ? `${cert.exam_duration} exam` : null,
    courses.length > 0 ? `${courses.length} ${courses.length === 1 ? "course" : "courses"} to prepare` : null,
    "Mock tests",
  ].filter((f): f is string => Boolean(f) && f!.length <= 34);
  // Pages rarely have their own picture: use the exam-prep course's cover.
  const prep = [...courses].reverse().find((c) => c.thumbnail_url);
  return ogCard({
    label: "Certification",
    title: cert?.title ?? "WebMagic Informatica",
    facts,
    pictureUrl: cert?.thumbnail_url ?? prep?.thumbnail_url,
  });
}
