/**
 * Helpers for Server Actions that can be submitted from more than one page
 * (e.g. a lesson's details form, which lives both on its content-library page
 * and inside the course editor's Curriculum pane). Such forms carry a hidden
 * `return_to` field; the action redirects back there instead of to its
 * default page, so the editor keeps its tab and selected item.
 *
 * Only same-origin course-editor paths are honoured -- anything else (an
 * absolute URL, `//host`, a different app route) falls back to the default,
 * so `return_to` can't be abused as an open redirect.
 */

const COURSE_EDITOR_PATH = /^\/instructor\/courses\/[A-Za-z0-9-]+\/edit(?:\?[^#\s]*)?$/;

export function readReturnTo(formData: FormData | undefined, fallback: string): string {
  const raw = formData?.get("return_to");
  if (typeof raw !== "string" || !COURSE_EDITOR_PATH.test(raw)) return fallback;
  return raw;
}

/** Like readReturnTo, but only accepts the editor of one specific course. */
export function readCourseReturnTo(formData: FormData | undefined, courseId: string): string {
  const fallback = `/instructor/courses/${courseId}/edit`;
  const path = readReturnTo(formData, fallback);
  return path === fallback || path.startsWith(`${fallback}?`) ? path : fallback;
}

/** Sets (or replaces) the `?error=` message on a same-origin path. */
export function withErrorParam(path: string, message: string): string {
  const url = new URL(path, "http://localhost");
  url.searchParams.set("error", message);
  return `${url.pathname}${url.search}`;
}

/** Drops a stale `?error=` from a path being redirected to after success. */
export function withoutErrorParam(path: string): string {
  const url = new URL(path, "http://localhost");
  url.searchParams.delete("error");
  return `${url.pathname}${url.search}`;
}
