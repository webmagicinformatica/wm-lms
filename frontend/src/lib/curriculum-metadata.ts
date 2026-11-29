import "server-only";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { pageMetadata } from "@/lib/seo";
import { CourseCatalogDetail } from "@/lib/types";

/** The public course payload, fetched once per request (page + metadata). */
export const getCatalogCourse = cache((slug: string) =>
  apiFetchOrNotFound<CourseCatalogDetail>(`/api/catalog/courses/${slug}`),
);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Lesson, quiz and lab IDs are UUIDs. Anything else (an old WordPress item
 * slug that slipped past the redirects, a typo) is a real 404, not the error
 * page the API's 422 would otherwise cause.
 */
export function notFoundUnlessUuid(id: string): void {
  if (!UUID_RE.test(id)) notFound();
}

const KIND_LABEL = { lesson: "Lesson", quiz: "Quiz", lab: "Hands-on lab" } as const;
const KIND_PATH = { lesson: "lessons", quiz: "quizzes", lab: "labs" } as const;

/**
 * Title/description for a lesson, quiz or lab page:
 * "<item> | <course> | WebMagic Informatica" (the site name comes from the
 * root layout's title template). Free-preview items are indexable; anything
 * behind enrollment is noindex (follow), since crawlers only ever see its
 * "Enrollment required" placeholder.
 */
export async function curriculumItemMetadata(
  slug: string,
  kind: keyof typeof KIND_LABEL,
  id: string,
): Promise<Metadata> {
  notFoundUnlessUuid(id);
  const course = await getCatalogCourse(slug);
  const candidates: { id: string; title: string; is_preview: boolean }[] =
    kind === "lab"
      ? course.labs
      : kind === "lesson"
        ? course.sections.flatMap((s) => s.lessons)
        : course.sections.flatMap((s) => s.quizzes);
  const item = candidates.find((x) => x.id === id);
  if (!item) return { title: course.title, robots: { index: false, follow: true } };

  const meta = pageMetadata({
    title: `${item.title} | ${course.title}`,
    description: `${KIND_LABEL[kind]} in the ${course.title} course. ${course.description ?? ""}`,
    path: `/courses/${slug}/${KIND_PATH[kind]}/${id}`,
    image: course.thumbnail_url,
    type: "article",
  });
  return item.is_preview ? meta : { ...meta, robots: { index: false, follow: true } };
}
