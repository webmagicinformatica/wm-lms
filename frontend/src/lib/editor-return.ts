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

const COURSE_EDITOR_PATH = /^\/instructor\/courses\/[A-Za-z0-9-]+\/edit$/;
/** The only query params the course editor reads (tab, selected item). */
const EDITOR_PARAMS = ["tab", "item"] as const;

export function readReturnTo(formData: FormData | undefined, fallback: string): string {
  const raw = formData?.get("return_to");
  // Must be a plain root-relative path: not `//host`, `/\host`, or absolute.
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return fallback;
  }
  let url: URL;
  try {
    url = new URL(raw, "http://localhost");
  } catch {
    return fallback;
  }
  if (url.origin !== "http://localhost" || !COURSE_EDITOR_PATH.test(url.pathname)) return fallback;
  // Re-serialize only the known params, dropping anything else.
  const params = new URLSearchParams();
  for (const key of EDITOR_PARAMS) {
    const value = url.searchParams.get(key);
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${url.pathname}?${query}` : url.pathname;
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
