import Link from "next/link";

import { CourseBanner } from "@/components/course-banner";
import { BookOpenIcon, ChevronRightIcon, QuizIcon, RouteIcon } from "@/components/ui/icons";
import type { CourseRecommendation } from "@/lib/types";

import { CARD, FOCUS, plural } from "./ui";
import { courseTotals, itemSummary } from "@/lib/course-items";

const STEPS = [
  {
    icon: BookOpenIcon,
    title: "Pick your first course",
    text: "Self-paced video lessons with hands-on labs.",
    href: "/courses",
    tone: "bg-accent/15 text-foreground",
  },
  {
    icon: RouteIcon,
    title: "Start a career track",
    text: "A step-by-step route to a job-ready skill set.",
    href: "/career-tracks",
    tone: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  {
    icon: QuizIcon,
    title: "Check your exam readiness",
    text: "A free 15-question check before a certification exam.",
    href: "/mock-tests",
    tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  },
];

/** Hero for a brand-new learner with no courses yet. Step 1 is backed by the
 * top two recommended courses, so the first step points at real courses. */
export function WelcomeCard({
  firstName,
  recommendations,
}: {
  firstName: string;
  recommendations: CourseRecommendation[];
}) {
  const picks = recommendations.slice(0, 2);
  return (
    <section aria-labelledby="welcome-heading" className={`${CARD} relative flex flex-col gap-5 overflow-hidden p-5 sm:p-6`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl dark:bg-accent/10"
      />
      <div className="relative flex flex-col gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
          Welcome aboard
        </span>
        <h2 id="welcome-heading" className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Let&apos;s get you started, {firstName}
        </h2>
        <p className="max-w-xl text-sm text-muted">
          Three quick ways to begin. Your progress, streak and rewards show up here as soon as you finish your first lesson.
        </p>
      </div>
      <ol className="relative grid gap-3 2xl:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.href} className="min-w-0">
            <Link
              href={step.href}
              className={`group flex h-full items-start gap-3 rounded-xl border border-border bg-surface/80 p-4 transition-colors hover:border-accent/70 2xl:flex-col ${FOCUS}`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${step.tone}`}>
                <step.icon className="h-5 w-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-xs font-semibold text-muted">Step {i + 1}</span>
                <span className="text-sm font-semibold text-foreground">{step.title}</span>
                <span className="text-xs text-muted">{step.text}</span>
              </span>
              <ChevronRightIcon className="mt-3 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 2xl:hidden" />
            </Link>
          </li>
        ))}
      </ol>
      {picks.length > 0 && (
        <div className="relative flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Good first courses for you</h3>
          <ul className={`grid gap-2 ${picks.length === 2 ? "sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" : ""}`}>
            {picks.map((rec) => (
              <li key={rec.course_id} className="min-w-0">
                <Link
                  href={`/courses/${rec.slug}`}
                  className={`group flex min-h-16 items-center gap-3 rounded-xl border border-border bg-surface p-2 pr-3 transition-colors hover:border-accent/70 ${FOCUS}`}
                >
                  <CourseBanner
                    thumbnailUrl={rec.thumbnail_url}
                    seed={rec.slug}
                    alt=""
                    sizes="80px"
                    className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-border"
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="line-clamp-1 text-sm font-semibold text-foreground">{rec.title}</span>
                    <span className="truncate text-xs text-muted">
                      {itemSummary(courseTotals(rec)) || plural(rec.lesson_count, "lesson")}
                      {rec.category_name ? ` · ${rec.category_name}` : ""}
                    </span>
                  </span>
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
