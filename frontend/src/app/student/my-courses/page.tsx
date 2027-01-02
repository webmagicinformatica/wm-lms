import Link from "next/link";
import { Suspense } from "react";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { getEnrollmentSummaries } from "@/lib/student";
import { Certificate, StudentEnrollmentSummary } from "@/lib/types";
import { MyCourseCard } from "@/components/student/my-course-card";
import { EmptyState } from "@/components/ui/empty-state";
import { BookOpenIcon, SearchIcon, TrophyIcon } from "@/components/ui/icons";
import { PushOptIn } from "@/components/push-opt-in";

import { MyCoursesToolbar } from "./my-courses-toolbar";
import { COURSE_TABS, CourseSort, PANEL_ID, parseSort, parseTab, tabId } from "./filters";
import { HubTabs, LEARNING_TABS } from "@/components/student/hub-tabs";
import { KIND_META, type StudentTracks } from "@/lib/student-tracks";

function sortEnrollments(list: StudentEnrollmentSummary[], sort: CourseSort): StudentEnrollmentSummary[] {
  const sorted = [...list];
  if (sort === "title") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sort === "progress") {
    sorted.sort((a, b) => b.percent - a.percent || a.title.localeCompare(b.title));
  } else {
    // Recently studied first; never-started courses fall back to when the
    // student enrolled.
    const key = (e: StudentEnrollmentSummary) => Date.parse(e.last_activity_at ?? e.enrolled_at ?? "") || 0;
    sorted.sort((a, b) => key(b) - key(a));
  }
  return sorted;
}

export default async function MyCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; sort?: string }>;
}) {
  await requireRole("ADMIN", "STUDENT");
  const params = await searchParams;
  const tab = parseTab(params.tab);
  const sort = parseSort(params.sort);
  const q = (params.q ?? "").trim();

  const [enrollments, certificates, tracks] = await Promise.all([
    // Slim SQL-aggregate rows; the full /api/student/enrollments payload
    // (nested course tree per enrollment) isn't needed for the cards.
    getEnrollmentSummaries(),
    apiFetch<Certificate[]>("/api/student/certificates").catch(() => [] as Certificate[]),
    apiFetch<StudentTracks>("/api/student/tracks").catch(() => null),
  ]);
  const myTracks = (tracks?.following ?? []).filter((t) => t.completed_courses < t.total_courses).slice(0, 3);
  const active = enrollments.filter((e) => e.status === "ACTIVE");
  const certificateByCourse = new Map(
    certificates.filter((c) => c.status === "ISSUED" && c.course_id).map((c) => [c.course_id as string, c]),
  );
  const isCompleted = (e: StudentEnrollmentSummary) => e.percent >= 100 || certificateByCourse.has(e.course_id);

  const completed = active.filter(isCompleted);
  // A course that hasn't opened yet is listed under "All" only.
  const inProgress = active.filter((e) => !isCompleted(e) && !e.coming_soon);
  const comingSoonCount = active.filter((e) => e.coming_soon && !isCompleted(e)).length;
  const counts = { progress: inProgress.length, completed: completed.length, all: active.length };
  const byTab = tab === "progress" ? inProgress : tab === "completed" ? completed : active;
  const needle = q.toLowerCase();
  const visible = sortEnrollments(
    needle ? byTab.filter((e) => e.title.toLowerCase().includes(needle)) : byTab,
    sort,
  );
  const tabLabel = COURSE_TABS.find((t) => t.key === tab)?.label ?? "";

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={LEARNING_TABS} label="My learning" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Learning</h1>
          <p className="mt-1 text-sm text-muted">
            {active.length} enrolled · {inProgress.length} in progress · {completed.length} completed
          </p>
        </div>
        <Link
          href="/courses"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          Explore catalog
        </Link>
      </div>

      {myTracks.length > 0 && (
        <section aria-label="Your tracks" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Your tracks</h2>
            <Link href="/student/my-courses/tracks" className="text-sm font-medium text-accent hover:text-accent-hover">
              All paths &amp; tracks →
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {myTracks.map((t) => (
              <Link
                key={`${t.kind}-${t.slug}`}
                href="/student/my-courses/tracks"
                className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 hover:border-accent/60"
              >
                <span className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${KIND_META[t.kind].badge}`}>
                  {KIND_META[t.kind].label}
                </span>
                <span className="truncate font-medium text-foreground">{t.title}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-border" aria-hidden>
                  <span className={`block h-full ${KIND_META[t.kind].bar}`} style={{ width: `${t.percent}%` }} />
                </span>
                <span className="text-xs text-muted">
                  {Math.round(t.percent)}% · {t.completed_courses}/{t.total_courses} courses
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <PushOptIn audience="student" />

      {active.length === 0 ? (
        <EmptyState
          icon={<BookOpenIcon />}
          title="You're not enrolled in any courses yet"
          action={{ href: "/courses", label: "Browse courses" }}
        >
          Pick a course from the catalog to start learning. It will show up here with your progress.
        </EmptyState>
      ) : (
        <>
          <Suspense>
            <MyCoursesToolbar tab={tab} q={q} sort={sort} counts={counts} />
          </Suspense>

          <section id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(tab)} tabIndex={0} className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground">
            {visible.length === 0 ? (
              q ? (
                <EmptyState icon={<SearchIcon />} title={`No courses match “${q}”`}>
                  Try a different search, or look under another tab.
                </EmptyState>
              ) : tab === "completed" ? (
                <EmptyState icon={<TrophyIcon />} title="No completed courses yet">
                  Finish every lesson in a course to complete it and earn its certificate.
                </EmptyState>
              ) : (
                <EmptyState
                  icon={<BookOpenIcon />}
                  title="Nothing in progress"
                  action={{ href: "/courses", label: "Find your next course" }}
                >
                  {comingSoonCount > 0
                    ? "You've finished every course that's open. Nice work."
                    : "You've completed every course you're enrolled in. Nice work."}
                </EmptyState>
              )
            ) : (
              <>
                <h2 className="sr-only">
                  {tabLabel} courses ({visible.length})
                </h2>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-4 lg:gap-5">
                  {visible.map((enrollment) => (
                    <li key={enrollment.enrollment_id}>
                      <MyCourseCard
                        enrollment={enrollment}
                        completed={isCompleted(enrollment)}
                        certificate={certificateByCourse.get(enrollment.course_id)}
                      />
                    </li>
                  ))}
                </ul>
              </>
            )}
            {tab === "progress" && !q && comingSoonCount > 0 && (
              <p className="mt-4 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
                {comingSoonCount === 1 ? "1 more course is yours when it opens." : `${comingSoonCount} more courses are yours when they open.`}{" "}
                <Link href="/student/my-courses?tab=all" className="font-medium text-accent underline hover:text-accent-hover">
                  See all your courses
                </Link>
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
