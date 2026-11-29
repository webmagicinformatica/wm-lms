export type TrackKind = "learning_path" | "career_track" | "certification";

export type TrackCourse = {
  course_id: string;
  slug: string;
  title: string;
  thumbnail_url: string | null;
  stage: string | null;
  percent: number;
  state: "done" | "in_progress" | "enrolled" | "not_enrolled";
};

export type StudentTrack = {
  kind: TrackKind;
  slug: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  url: string;
  total_courses: number;
  enrolled_courses: number;
  completed_courses: number;
  percent: number;
  courses: TrackCourse[];
  next_course: TrackCourse | null;
  reason: string | null;
  started: boolean;
};

export type StudentTracks = {
  /** Tracks the learner started (Start track). */
  following: StudentTrack[];
  /** Not started, but the learner takes some of their courses. */
  touched: StudentTrack[];
  recommended: StudentTrack[];
  counts: Record<TrackKind, number>;
};

export const KIND_META: Record<TrackKind, { label: string; plural: string; href: string; badge: string; bar: string; glow: string }> = {
  learning_path: {
    label: "Learning path",
    plural: "Learning paths",
    href: "/learning-paths",
    badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    bar: "bg-sky-500",
    glow: "from-sky-500/15",
  },
  career_track: {
    label: "Career track",
    plural: "Career tracks",
    href: "/career-tracks",
    badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
    bar: "bg-violet-500",
    glow: "from-violet-500/15",
  },
  certification: {
    label: "Certification track",
    plural: "Certification tracks",
    href: "/certifications",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    bar: "bg-emerald-500",
    glow: "from-emerald-500/15",
  },
};

/** API kind for a track ("career_track" is stored as a learning path). */
export type TrackApiKind = "learning_path" | "career_track" | "certification";

function codePoint(n: number, fallback: string) {
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : fallback;
}

/** Track descriptions are admin-authored HTML; cards show them as one line
 * of plain text, with common entities decoded. */
export function plainText(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]{1,6});/gi, (m, n: string) => codePoint(parseInt(n, 16), m))
    .replace(/&#(\d{1,7});/g, (m, n: string) => codePoint(Number(n), m))
    .replace(/&amp;/g, "&") // last, so "&amp;lt;" stays "&lt;"
    .replace(/\s+/g, " ")
    .trim();
}
