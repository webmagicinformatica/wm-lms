import Link from "next/link";

import { BeakerIcon, CheckCircleIcon, PlayCircleIcon, QuizIcon } from "@/components/ui/icons";
import { flattenCurriculum } from "@/lib/curriculum";
import { formatClockDuration } from "@/lib/format";
import type { CourseCatalogDetail } from "@/lib/types";

type Row = { title: string; kind: "done" | "current" | "lab" | "quiz" | "todo"; time?: string };

export type HeroCourse = {
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  rows: Row[];
  /** 1-based number of the "current" lesson, and the course's lesson total. */
  lessonNumber: number;
  lessonTotal: number;
  /** Length of the current lesson in seconds (0 when unknown). */
  currentSeconds: number;
};

// Used only when no published course has lessons yet.
const FALLBACK: HeroCourse = {
  slug: "",
  title: "Cloud Fundamentals",
  thumbnailUrl: null,
  rows: [
    { title: "What is the cloud?", kind: "done", time: "6:12" },
    { title: "Regions, zones and pricing", kind: "done", time: "8:40" },
    { title: "Deploy your first container", kind: "current", time: "11:05" },
    { title: "Lab: Ship an app to the cloud", kind: "lab" },
    { title: "Quiz: Cloud basics", kind: "quiz" },
  ],
  lessonNumber: 3,
  lessonTotal: 12,
  currentSeconds: 665,
};

/**
 * The first five items of a real published course (P5-05), shaped for the
 * mock-up: lessons before the "current" one are ticked, labs and quizzes keep
 * their icons. Null when the course has no lessons to show.
 */
export function heroCourseFrom(course: CourseCatalogDetail): HeroCourse | null {
  const flat = flattenCurriculum(course.sections, course.labs);
  const lessons = new Map(course.sections.flatMap((s) => s.lessons).map((l) => [l.id, l]));
  const labs = new Map(course.labs.map((l) => [l.id, l]));
  const items = flat.slice(0, 5);
  const lessonIdx = items.flatMap((item, i) => (item.kind === "lesson" ? [i] : []));
  if (lessonIdx.length === 0) return null;
  // The third item if it's a lesson, else the latest lesson before it, else the first lesson.
  const current = lessonIdx.filter((i) => i <= 2).pop() ?? lessonIdx[0];
  const seconds = (id: string, kind: string) =>
    kind === "lesson" ? (lessons.get(id)?.duration_seconds ?? 0) : kind === "lab" ? (labs.get(id)?.duration_seconds ?? 0) : 0;
  const rows: Row[] = items.map((item, i) => {
    const s = seconds(item.id, item.kind);
    const time = item.kind === "lesson" && s > 0 ? formatClockDuration(s) : undefined;
    if (i === current) return { title: item.title, kind: "current", time };
    if (i < current && item.kind === "lesson") return { title: item.title, kind: "done", time };
    if (item.kind === "lab") return { title: item.title, kind: "lab" };
    if (item.kind === "quiz") return { title: item.title, kind: "quiz" };
    return { title: item.title, kind: "todo", time };
  });
  const lessonTotal = flat.filter((i) => i.kind === "lesson").length;
  const lessonNumber = flat.slice(0, current + 1).filter((i) => i.kind === "lesson").length;
  return {
    slug: course.slug,
    title: course.title,
    thumbnailUrl: course.thumbnail_url,
    rows,
    lessonNumber,
    lessonTotal,
    currentSeconds: seconds(items[current].id, "lesson"),
  };
}

/**
 * Illustration for the homepage hero in self-paced mode: a stylised version
 * of the real course player (video, progress, lesson list with a lab and a
 * quiz), filled with a real published course (links to it), instead of the
 * live-class photo. Pure markup, so it stays sharp and follows the theme.
 */
export function HeroCoursePlayer({ course }: { course?: HeroCourse | null }) {
  const c = course ?? FALLBACK;
  const current = c.rows.find((r) => r.kind === "current");
  const progress = c.lessonTotal > 0 ? Math.max(5, Math.round(((c.lessonNumber - 1) / c.lessonTotal) * 100)) : 25;
  const watched = c.currentSeconds > 0 ? `${formatClockDuration(Math.round(c.currentSeconds * 0.4))} / ${formatClockDuration(c.currentSeconds)}` : null;

  const frame = (
    <div aria-hidden className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-accent/10 blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl transition-transform group-hover:-translate-y-0.5">
        <div className="flex items-center gap-1.5 border-b border-border px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
          <span className="ml-3 truncate text-xs text-muted">
            {c.title} · Lesson {c.lessonNumber} of {c.lessonTotal}
          </span>
        </div>

        <div className="grid grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-3 p-4">
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-600">
              {c.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:14px_14px]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-violet-600 shadow-lg">
                <PlayCircleIcon className="h-8 w-8" />
              </span>
              <div className="absolute inset-x-3 bottom-2.5 flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                  <div className="h-full w-2/5 rounded-full bg-white" />
                </div>
                {watched && <span className="text-[10px] font-medium text-white">{watched}</span>}
              </div>
            </div>
            <div>
              <p className="line-clamp-1 text-sm font-semibold text-foreground">{current?.title}</p>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-background">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                </div>
                <span className="text-[10px] text-muted">{progress}% complete</span>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="rounded-md border border-border px-2.5 py-1 text-[10px] text-muted">Previous</span>
              <span className="rounded-md bg-accent px-2.5 py-1 text-[10px] font-semibold text-accent-foreground">Next</span>
            </div>
          </div>

          <ul className="flex flex-col border-l border-border bg-background/40 py-2">
            <li className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">Course content</li>
            {c.rows.map((row, i) => (
              <li
                key={`${i}-${row.title}`}
                className={`flex items-center gap-2 px-3 py-2 text-[11px] ${
                  row.kind === "current" ? "bg-accent/10 font-semibold text-accent" : "text-foreground"
                }`}
              >
                {row.kind === "done" ? (
                  <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : row.kind === "lab" ? (
                  <BeakerIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                ) : row.kind === "quiz" ? (
                  <QuizIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                ) : (
                  <PlayCircleIcon className={`h-3.5 w-3.5 shrink-0 ${row.kind === "todo" ? "text-muted" : ""}`} />
                )}
                <span className="min-w-0 flex-1 truncate">{row.title}</span>
                {row.time && <span className="shrink-0 text-[10px] text-muted">{row.time}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );

  if (!c.slug) return frame;
  return (
    <Link href={`/courses/${c.slug}`} className="group block rounded-2xl" aria-label={`Preview the ${c.title} course`}>
      {frame}
    </Link>
  );
}
