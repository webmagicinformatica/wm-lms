import "server-only";

import { CERT_VENDORS, OTHER_VENDOR, certVendorOf } from "@/lib/cert-vendors";
import type { LearnColumn, LearnLink } from "@/lib/site-menu";
import { PUBLIC_DATA_TAG } from "@/lib/public-cache";
import { courseTotals, itemSummary } from "@/lib/course-items";

/** `GET /api/public/nav-catalog` (backend routes/nav_catalog.py). */
export type NavCatalog = {
  course_count: number;
  practice_lab_course_count: number;
  popular_courses: { id: string; title: string; slug: string; image_url: string | null; lesson_count: number; lab_count?: number; quiz_count?: number }[];
  categories: { id: string; name: string; slug: string; course_count: number }[];
  career_track_count: number;
  career_tracks: NavTrack[];
  learning_path_count: number;
  learning_paths: NavTrack[];
  certifications: {
    title: string;
    slug: string;
    cert_names: string[];
    icon_url: string | null;
    course_count: number;
    has_mock_tests: boolean;
  }[];
  mock_test_count: number;
};

type NavTrack = {
  title: string;
  slug: string;
  summary: string | null;
  image_url: string | null;
  course_count: number;
};

/** Seconds the header keeps the catalog summary before asking the API again. */
const REVALIDATE_SECONDS = 300;

/**
 * Public and identical for everyone, so it's cached in Next's data cache
 * (not per request like apiFetch): the header renders on every page and
 * mustn't wait on five catalog queries. Null when the API is unreachable;
 * the menu then falls back to plain links.
 */
export async function getNavCatalog(): Promise<NavCatalog | null> {
  try {
    const response = await fetch(`${process.env.API_URL}/api/public/nav-catalog`, {
      next: { revalidate: REVALIDATE_SECONDS, tags: ["nav-catalog", PUBLIC_DATA_TAG] },
    });
    if (!response.ok) return null;
    return (await response.json()) as NavCatalog;
  } catch {
    return null;
  }
}

/** Fewer categories than this and the Courses column lists popular courses instead. */
const MIN_CATEGORIES = 3;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The four goal-based columns of the Learn mega menu. Empty ones are left out (Courses always shows). */
/** `premiumEnabled`: mock tests are part of Premium (Phase 2e), so their row
 * leads with the free readiness check instead of "timed practice exams". */
export function learnColumns(catalog: NavCatalog | null, { premiumEnabled = false }: { premiumEnabled?: boolean } = {}): LearnColumn[] {
  const columns: LearnColumn[] = [];
  const c = catalog;

  columns.push({
    id: "courses",
    title: "Courses",
    // Only promise labs when the catalog has some.
    blurb: c && c.practice_lab_course_count > 0 ? "Self-paced, with hands-on labs" : "Self-paced, at your own pace",
    links: [
      // Browse by topic once there are a few; until then show the most
      // popular courses themselves, with their images.
      ...(c && c.categories.length >= MIN_CATEGORIES
        ? c.categories.map((cat) => ({
            label: cat.name,
            href: `/courses?category_id=${cat.id}`,
            count: cat.course_count,
          }))
        : (c?.popular_courses ?? []).map((course) => ({
            label: course.title,
            href: `/courses/${course.slug}`,
            summary: itemSummary(courseTotals(course)) || plural(course.lesson_count, "lesson"),
            image: course.image_url,
            seed: course.id, // same seed as its card on /courses
          }))),
      ...(c && c.practice_lab_course_count > 0
        ? [{ label: "Practice labs", href: "/courses?practice_labs=1", count: c.practice_lab_course_count }]
        : []),
    ],
    all: { label: c && c.course_count > 0 ? `All ${plural(c.course_count, "course")}` : "All courses", href: "/courses" },
  });

  if (c && c.career_tracks.length > 0) {
    columns.push({
      id: "career-tracks",
      title: "Career tracks",
      blurb: "Routes to a job role",
      links: c.career_tracks.map((t) => ({
        label: t.title,
        href: `/learning-paths/${t.slug}`,
        summary: t.summary,
        image: t.image_url,
        seed: t.title, // same seed as its card on /learning-paths
      })),
      all: {
        label: c.career_track_count > c.career_tracks.length ? `All ${c.career_track_count} career tracks` : "All career tracks",
        href: "/learning-paths?kind=career-track",
      },
    });
  }

  if (c && (c.certifications.length > 0 || c.mock_test_count > 0)) {
    const byVendor = new Map<string, number>();
    for (const cert of c.certifications) {
      const v = certVendorOf(cert.title, cert.cert_names);
      byVendor.set(v, (byVendor.get(v) ?? 0) + 1);
    }
    const known = CERT_VENDORS.filter((v) => byVendor.has(v.id));
    let links: LearnLink[] = known.map((v) => ({
      label: v.name,
      href: `/certifications#${v.id}`,
      count: byVendor.get(v.id),
    }));
    const other = byVendor.get(OTHER_VENDOR.id) ?? 0;
    if (other > 0 && known.length > 0) {
      links.push({ label: OTHER_VENDOR.name, href: `/certifications#${OTHER_VENDOR.id}`, count: other });
    } else if (other > 0) {
      // No recognised vendor yet: list the tracks themselves.
      links = c.certifications.slice(0, 5).map((cert) => ({ label: cert.title, href: `/certifications/${cert.slug}` }));
    }
    columns.push({
      id: "certifications",
      // Short title so the column header stays on one line at 1280px; the
      // blurb and the highlighted row cover mock tests.
      title: "Certifications",
      blurb: c.mock_test_count > 0 ? "Exam prep and mock tests" : "Exam prep by vendor",
      links,
      feature:
        c.mock_test_count > 0
          ? {
              label: "Mock tests",
              href: "/mock-tests",
              summary: premiumEnabled
                ? "Free readiness check, full exams in Premium"
                : `Timed practice exams for ${plural(c.mock_test_count, "certification")}`,
            }
          : undefined,
      all: { label: "All certifications", href: "/certifications" },
    });
  }

  if (c && c.learning_paths.length > 0) {
    columns.push({
      id: "learning-paths",
      title: "Learning paths",
      blurb: "One stack, in depth",
      links: c.learning_paths.map((p) => ({
        label: p.title,
        href: `/learning-paths/${p.slug}`,
        summary: plural(p.course_count, "course"),
      })),
      all: {
        label: c.learning_path_count > c.learning_paths.length ? `All ${c.learning_path_count} learning paths` : "All learning paths",
        href: "/learning-paths?kind=technology",
      },
    });
  }

  return columns;
}
