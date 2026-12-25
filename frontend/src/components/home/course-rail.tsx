"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { Tool } from "@/lib/types";
import { ToolAvatar, toolIconToneClass } from "@/components/ui/tool-icon";
import {
  BeakerIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  PlayCircleIcon,
  QuizIcon,
} from "@/components/ui/icons";

export type RailCourse = {
  id: string;
  slug: string;
  title: string;
  /** Plain text (HTML stripped on the server). */
  summary: string;
  category: string;
  thumbnailUrl: string | null;
  lessonCount: number;
  /** Hands-on labs (P10-26): they take real time too. */
  labCount?: number;
  quizCount?: number;
  hours: number;
  free: boolean;
  tools: Tool[];
};

// Card covers: a gradient per category so the row reads as varied without
// needing uploaded thumbnails. Unknown categories cycle through the rest.
const COVERS: Record<string, string> = {
  devops: "from-sky-500 to-indigo-600",
  cloud: "from-cyan-500 to-blue-600",
  "agentic ai": "from-violet-500 to-fuchsia-600",
  ai: "from-violet-500 to-fuchsia-600",
  security: "from-emerald-500 to-teal-600",
  kubernetes: "from-blue-500 to-indigo-700",
};
const FALLBACK_COVERS = ["from-orange-500 to-rose-600", "from-teal-500 to-cyan-600", "from-indigo-500 to-purple-600"];

function coverFor(category: string, index: number) {
  return COVERS[category.toLowerCase()] ?? FALLBACK_COVERS[index % FALLBACK_COVERS.length];
}

/**
 * The card footer: one small stat per kind of item (P10-26: labs and quizzes take real time too), number on top and
 * a short label under it, so "43 lessons · 20 labs · 9 quizzes · 10 h" never wraps on a 280px card.
 */
function CourseStats({ course }: { course: RailCourse }) {
  const stats = [
    { icon: PlayCircleIcon, value: course.lessonCount, label: course.lessonCount === 1 ? "lesson" : "lessons" },
    { icon: BeakerIcon, value: course.labCount ?? 0, label: course.labCount === 1 ? "lab" : "labs" },
    { icon: QuizIcon, value: course.quizCount ?? 0, label: course.quizCount === 1 ? "quiz" : "quizzes" },
    { icon: ClockIcon, value: course.hours, label: course.hours === 1 ? "hour" : "hours" },
  ].filter((s) => s.value > 0);
  if (stats.length === 0) return null;
  return (
    <dl
      className="mt-auto grid border-t border-border pt-3"
      style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
    >
      {stats.map(({ icon: Icon, value, label }, i) => (
        <div key={label} className={`flex min-w-0 flex-col items-center gap-0.5 ${i > 0 ? "border-l border-border" : ""}`}>
          <dt className="order-last truncate text-[11px] text-muted">{label}</dt>
          <dd className="flex items-center gap-1 text-sm font-semibold tabular-nums text-foreground">
            <Icon className="h-3.5 w-3.5 shrink-0 text-muted" />
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CourseCard({ course, index }: { course: RailCourse; index: number }) {
  const logos = course.tools.filter((t) => t.icon_url).slice(0, 3);
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-lg sm:w-[280px]"
    >
      <div className={`relative flex aspect-[16/9] items-center justify-center bg-gradient-to-br ${coverFor(course.category, index)}`}>
        {course.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <>
            <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:16px_16px]" />
            {logos.length > 0 ? (
              <div className="relative flex items-center gap-3">
                {logos.map((tool) => (
                  <span key={tool.id} className="flex h-14 w-14 items-center justify-center rounded-xl bg-white p-2 shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tool.icon_url!}
                      alt=""
                      data-icon-tone={tool.icon_tone ?? undefined}
                      className={`h-full w-full object-contain ${toolIconToneClass(tool.icon_tone, "white")}`}
                    />
                  </span>
                ))}
              </div>
            ) : (
              <PlayCircleIcon className="relative h-12 w-12 text-white/90" />
            )}
          </>
        )}
        {course.free && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-slate-900">
            FREE
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium uppercase tracking-wide text-muted">{course.category}</span>
          <span className="flex shrink-0 -space-x-1">
            {course.tools.slice(0, 4).map((tool) => (
              <ToolAvatar key={tool.id} tool={tool} size={20} />
            ))}
          </span>
        </div>
        <h3 className="line-clamp-2 font-semibold leading-snug text-foreground group-hover:underline">{course.title}</h3>
        <p className="line-clamp-2 text-sm text-muted">{course.summary}</p>
        <CourseStats course={course} />
      </div>
    </Link>
  );
}

/**
 * Homepage course row: category chips on top, one sideways-scrolling row of
 * cards (swipe on phones, arrow buttons on desktop).
 */
export function CourseRail({ courses }: { courses: RailCourse[] }) {
  const categories = ["All", ...Array.from(new Set(courses.map((c) => c.category)))];
  const [active, setActive] = useState("All");
  const scroller = useRef<HTMLDivElement>(null);
  const shown = active === "All" ? courses : courses.filter((c) => c.category === active);

  const scrollBy = (dir: 1 | -1) =>
    scroller.current?.scrollBy({ left: dir * (scroller.current.clientWidth * 0.8), behavior: "smooth" });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActive(cat);
                scroller.current?.scrollTo({ left: 0 });
              }}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                active === cat
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted hover:border-foreground/40 hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button
            type="button"
            aria-label="Scroll courses left"
            onClick={() => scrollBy(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted transition-colors hover:text-foreground"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll courses right"
            onClick={() => scrollBy(1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted transition-colors hover:text-foreground"
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-3 [scrollbar-width:thin]"
      >
        {shown.map((course, i) => (
          <CourseCard key={course.id} course={course} index={i} />
        ))}
      </div>
    </div>
  );
}
