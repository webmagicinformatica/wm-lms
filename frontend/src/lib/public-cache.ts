import "server-only";

import { revalidateTag } from "next/cache";

/** Cache tag on every cached public read (lib/public-fetch.ts, lib/nav-catalog.ts). */
export const PUBLIC_DATA_TAG = "public-data";

/**
 * API paths whose writes change what visitors see: everything under Admin,
 * plus the course editor (courses, sections, lessons, quizzes, labs).
 */
const PUBLIC_CONTENT_WRITE = /^\/api\/(admin|courses|sections|content)(\/|\?|$)/;

/**
 * Called by `apiFetch` after a successful write. When the write was an
 * admin or course-editor change, the cached public data is expired at once,
 * so the change shows on the next page load instead of up to five minutes
 * later. Outside a Server Action or Route Handler (e.g. during a render)
 * Next refuses to revalidate; that case simply waits for the five minutes.
 */
export function expirePublicDataAfterWrite(path: string, method: string | undefined): void {
  if (!method || method.toUpperCase() === "GET" || !PUBLIC_CONTENT_WRITE.test(path)) return;
  try {
    revalidateTag(PUBLIC_DATA_TAG, { expire: 0 });
  } catch {
    /* not in a Server Action / Route Handler */
  }
}
