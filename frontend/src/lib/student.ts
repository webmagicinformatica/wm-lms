import "server-only";

import { cache } from "react";

import { apiFetch } from "@/lib/api-client";
import { BookmarkedLesson, StudentEnrollmentSummary, User } from "@/lib/types";

/**
 * Per-request cached reads shared by the student layout (sidebar user card
 * and counts) and the pages under it, so rendering /student calls each
 * endpoint once even though both the layout and the page need the data.
 */
export const getMe = cache(() => apiFetch<User>("/api/auth/me"));

/** Slim progress rows (SQL counts + next lesson), most recently studied first. */
export const getEnrollmentSummaries = cache(() =>
  apiFetch<StudentEnrollmentSummary[]>("/api/student/enrollment-summaries"),
);

export const getMyBookmarks = cache(() => apiFetch<BookmarkedLesson[]>("/api/student/bookmarks"));

/** Lesson player URL for a course's lesson. */
export function lessonHref(courseSlug: string, lessonId: string) {
  return `/courses/${courseSlug}/lessons/${lessonId}`;
}

/** Where "continue" should land: the next unfinished lesson, else the course page. */
export function continueHref(summary: Pick<StudentEnrollmentSummary, "slug" | "next_lesson_id">) {
  return summary.next_lesson_id ? lessonHref(summary.slug, summary.next_lesson_id) : `/courses/${summary.slug}`;
}
