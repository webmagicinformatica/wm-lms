import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { CoursesPausedHome } from "@/components/home/courses-paused-home";
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/seo";
import { getHomepageSettings, hasRating } from "@/lib/homepage-settings";
import { publicFetch } from "@/lib/public-fetch";
import { findStaticImage } from "@/lib/static-image";
import { clampPercent } from "@/lib/format";
import {
  ClassroomCatalogItem,
  CourseCatalogDetail,
  CourseCatalogItem,
  CourseCatalogListResponse,
  Event,
  LearningPathCatalogItem,
  StudentEnrollmentSummary,
} from "@/lib/types";
import { getEnrollmentSummaries } from "@/lib/student";
import { ExploreTile } from "@/components/explore-tile";
import {
  BroadcastIcon,
  CheckCircleIcon,
  CloudIcon,
  InfinityIcon,
  LayersIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { ReviewGrid, getReviewGridData } from "@/components/reviews/review-grid";
import { CourseRail, RailCourse } from "@/components/home/course-rail";
import { WhyPanels } from "@/components/home/why-panels";
import { TalkToAdvisorButton } from "@/components/talk-to-advisor-card";
import { UpcomingEventsPanel } from "@/components/events/upcoming-events-panel";
import { alumniLogos } from "@/components/ui/company-logos";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";
import { getOptionalSession } from "@/lib/dal";
import { HeroCourse, HeroCoursePlayer, heroCourseFrom } from "@/components/home/hero-course-player";
import { PushOptIn } from "@/components/push-opt-in";
import { PremiumSection, PremiumToolsStrip } from "@/components/home/premium-section";
import { getPremiumStatus, shouldUpsell } from "@/lib/premium-status";
import type { MockPack } from "@/lib/mock-tests";

// Short proof points under the hero buttons.
const HERO_POINTS_LIVE = ["Live classes", "Small batches", "Hands-on labs", "Career support"];
const HERO_POINTS_ONLINE = ["Hands-on labs", "Learn at your own pace", "Certificate on completion"];

// The learner count, rating line, alumni logos and testimonials all come
// from Admin > Website & SEO > Homepage (lib/homepage-settings.ts), P5-01/02.

export const metadata: Metadata = {
  ...pageMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" }),
  // The layout's "%s | WebMagic Informatica" template would repeat the name.
  title: { absolute: HOME_TITLE },
};

function stripHtml(html: string | null): string {
  return (html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

const HOME_TRACK_SLUGS: {
  slug: string;
  badge: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  tools: string[];
}[] = [
  {
    slug: "cloud",
    badge: "CLOUD",
    title: "Master Cloud Technologies",
    description: "AWS, Azure, GCP, architecture, security, databases and more.",
    icon: <CloudIcon className="h-14 w-14" />,
    tools: ["aws", "azure", "gcp"],
  },
  {
    slug: "devops",
    badge: "DEVOPS",
    title: "Automate Everything",
    description: "CI/CD, Docker, Kubernetes, Terraform, Ansible and more.",
    icon: <InfinityIcon className="h-14 w-14" />,
    tools: ["docker", "kubernetes", "terraform", "ansible", "git"],
  },
  {
    slug: "ai",
    badge: "AI",
    title: "Build Intelligent Solutions",
    description: "New courses launching soon.",
    icon: <SparkleIcon className="h-14 w-14" />,
    tools: ["openai", "anthropic", "langchain", "huggingface"],
  },
];

// Cycled per-card for classroom tiles (live-training mode only).
const CLASSROOM_TILE_ICONS = [BroadcastIcon, UsersIcon, TrophyIcon, LayersIcon];
export default async function HomePage() {
  const features = await getSiteFeatures();
  const live = features.live_training_enabled;
  const session = await getOptionalSession();
  const isStudent = session?.role === "STUDENT";
  // P6-22: courses hidden from the site -> a simple page instead of the catalog homepage (admins still see it).
  if (!features.courses_visible && session?.role !== "ADMIN") {
    return <CoursesPausedHome loggedIn={!!session} isStudent={isStudent} />;
  }
  const premiumAudience = !session || isStudent;
  const [learningPaths, events, curatedCourses, classrooms, latestCourses, enrollments, premium, mockPacks, trust] = await Promise.all([
    publicFetch<LearningPathCatalogItem[]>("/api/catalog/learning-paths").catch(() => [] as LearningPathCatalogItem[]),
    live ? apiFetch<Event[]>("/api/events") : Promise.resolve([] as Event[]),
    publicFetch<CourseCatalogItem[]>("/api/catalog/featured-courses"),
    live
      ? publicFetch<ClassroomCatalogItem[]>("/api/catalog/classrooms")
      : Promise.resolve([] as ClassroomCatalogItem[]),
    publicFetch<CourseCatalogListResponse>("/api/catalog/courses?page=1&page_size=24").catch(
      () => ({ items: [] as CourseCatalogItem[] }) as CourseCatalogListResponse,
    ),
    isStudent
      ? getEnrollmentSummaries().catch(() => [] as StudentEnrollmentSummary[])
      : Promise.resolve([] as StudentEnrollmentSummary[]),
    getPremiumStatus(),
    // Mock-test packs for the Premium section's visual: only packs that exist.
    premiumAudience
      ? apiFetch<MockPack[]>("/api/mock-tests").catch(() => [] as MockPack[])
      : Promise.resolve([] as MockPack[]),
    getHomepageSettings(),
  ]);

  // Premium Career (P2-21): the full pitch for visitors and free learners,
  // a tools strip for members, nothing for admins/instructors or when
  // Premium is switched off.
  const showPremiumPitch = premiumAudience && !!premium && !premium.is_admin && shouldUpsell(premium);
  const showPremiumTools = isStudent && !!premium?.enabled && premium.active && !premium.is_admin;
  const premiumBlock = showPremiumPitch && premium ? (
    <PremiumSection
      status={premium}
      packs={mockPacks.map((p) => ({ code: p.exam_code, title: p.certification_title }))}
    />
  ) : showPremiumTools && premium ? (
    <PremiumToolsStrip name={premium.name} />
  ) : null;

  // Course row: the admin-curated picks first (Admin > Homepage), then the
  // newest published courses.
  const railCourses: RailCourse[] = [
    ...curatedCourses,
    ...latestCourses.items.filter((c) => !curatedCourses.some((f) => f.id === c.id)),
  ]
    .filter((c) => !c.coming_soon)
    .slice(0, 12)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      summary: stripHtml(c.description).slice(0, 180),
      category: c.category?.name ?? "Course",
      thumbnailUrl: c.thumbnail_url,
      lessonCount: c.lesson_count,
      hours: Math.round(c.total_duration_seconds / 3600),
      free: effectivePrice(c.price, features) === 0,
      tools: [...c.tools, ...c.certs],
    }));

  // Logged-in students: the course they're furthest into but haven't finished.
  const resumeEnrollment = enrollments
    .filter((e) => e.status === "ACTIVE" && e.percent < 100)
    .sort((a, b) => b.percent - a.percent)[0];

  // Only paths a visitor can start now (P5-04): no "Coming soon" tiles.
  const homeTracks = HOME_TRACK_SLUGS.flatMap((t) => {
    const path = learningPaths.find((p) => p.slug === t.slug);
    return path && path.course_count > 0 ? [{ ...t, path }] : [];
  });
  // The hero photo shows a live class, so it's only used in live-training
  // mode; self-paced mode shows the course-player illustration instead,
  // filled with the first real course of the row (P5-05), which also names
  // the sample certificate. Falls back to generic copy with no courses.
  const heroImage = live ? findStaticImage("hero") : null;
  // Of the first three courses, the one with the most lessons (a one-lesson
  // course makes a thin mock-up; the admin's order breaks ties), picked from
  // the list data so only that one course's curriculum is fetched, and only
  // when the mock-up is shown (not in live mode, where the photo is). The
  // reviews load alongside it, so the chip below knows whether #reviews
  // will render.
  const heroPick = heroImage
    ? undefined
    : railCourses.slice(0, 3).reduce<RailCourse | undefined>((best, c) => (!best || c.lessonCount > best.lessonCount ? c : best), undefined);
  const [heroCourse, reviewData] = await Promise.all([
    heroPick
      ? apiFetch<CourseCatalogDetail>(`/api/catalog/courses/${heroPick.slug}`)
          .then(heroCourseFrom)
          .catch((): HeroCourse | null => null)
      : Promise.resolve<HeroCourse | null>(null),
    getReviewGridData(trust),
  ]);
  const hasReviews = reviewData.items.length > 0;
  const ratingLine = hasRating(trust);
  const alumni = trust.show_alumni ? alumniLogos(trust.alumni_logos) : [];
  const heroPoints = live ? HERO_POINTS_LIVE : HERO_POINTS_ONLINE;
  const freeSignup = features.all_courses_free && !session;

  return (
    <main className="flex-1 bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden">
        {heroImage && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden"
            style={{
              height: "clamp(420px, 38vw, 640px)",
              maskImage: "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
            }}
          >
            <Image src={heroImage} alt="" fill priority sizes="100vw" className="object-cover" style={{ objectPosition: "65% 35%" }} />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-transparent sm:via-background/75" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          </div>
        )}
        {!heroImage && (
          <div className="pointer-events-none absolute -top-40 right-0 -z-0 h-[480px] w-[720px] rounded-full bg-accent/5 blur-3xl" />
        )}

        <div className="relative z-10 mx-auto grid w-full max-w-7xl gap-12 px-6 pb-12 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)] lg:items-center lg:pb-16">
          <div className="flex max-w-xl flex-col gap-6">
            <a
              href={ratingLine && hasReviews ? "#reviews" : "#courses"}
              className="flex w-fit items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:text-foreground"
            >
              {ratingLine ? (
                <>
                  <span className="flex text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <StarIcon key={i} className="h-3.5 w-3.5" />
                    ))}
                  </span>
                  <span>
                    <span className="font-semibold text-foreground">{trust.rating_value}</span>
                    {` from ${trust.rating_count} ${trust.rating_source} · ${trust.learner_count} learners`}
                  </span>
                </>
              ) : (
                <>
                  <UsersIcon className="h-3.5 w-3.5 text-accent" />
                  <span>
                    Trusted by <span className="font-semibold text-foreground">{trust.learner_count}</span> learners
                  </span>
                </>
              )}
            </a>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Learn Cloud, DevOps and AI by <span className="text-accent">doing it</span>.
            </h1>
            <p className="max-w-lg text-lg text-muted">
              {live
                ? "Live online training with real-world projects, industry experts, and career support to help you grow faster."
                : `Short video lessons and hands-on labs that take you from zero to job-ready${
                    features.all_courses_free ? ", completely free" : ""
                  }.`}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                href={freeSignup ? "/signup" : "/courses"}
                className="rounded-lg bg-accent px-6 py-3 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent-hover"
              >
                {freeSignup ? "Start learning free" : "Browse courses"}
              </Link>
              {live ? (
                <TalkToAdvisorButton />
              ) : (
                <Link href="#courses" className="text-sm font-semibold text-foreground hover:underline">
                  See the courses &darr;
                </Link>
              )}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              {heroPoints.map((point) => (
                <li key={point} className="flex items-center gap-1.5">
                  <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          {!heroImage && (
            <div className="hidden lg:block">
              <HeroCoursePlayer course={heroCourse} />
            </div>
          )}
        </div>

        {/* Alumni logos -- instant credibility, right under the hero. */}
        {alumni.length > 0 && (
          <div className="relative z-10 border-y border-border bg-surface/50">
            <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-3 px-6 py-6 lg:flex-row lg:gap-10">
              {trust.alumni_heading && (
                <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">{trust.alumni_heading}</span>
              )}
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 opacity-70 grayscale lg:flex-1 lg:justify-between">
                {alumni.map(({ name, Logo }) => (
                  <div key={name} className="flex h-10 w-28 items-center justify-center">
                    <Logo className="h-7 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Logged-in students: jump straight back into their current course. */}
      {resumeEnrollment && (
        <div className="mx-auto w-full max-w-7xl px-6 pt-10">
          <Link
            href={`/courses/${resumeEnrollment.slug}`}
            className="group flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-foreground/30 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Continue learning</p>
              <p className="truncate text-lg font-semibold text-foreground">{resumeEnrollment.title}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 w-40 overflow-hidden rounded-full bg-background">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${clampPercent(resumeEnrollment.percent)}%` }} />
                </div>
                <span className="text-xs text-muted">{Math.round(clampPercent(resumeEnrollment.percent))}% complete</span>
              </div>
            </div>
            <span className="shrink-0 rounded-lg bg-accent px-5 py-2.5 text-center text-sm font-semibold text-accent-foreground transition-colors group-hover:bg-accent-hover">
              Continue &rarr;
            </span>
          </Link>
        </div>
      )}

      {/* Live-training mode: classrooms */}
      {classrooms.length > 0 && (
        <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 pt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">Live classrooms</h2>
              <p className="mt-1 text-muted">Bundled training programs run as live, scheduled batches</p>
            </div>
            <Link href="/classrooms" className="text-sm font-semibold text-foreground hover:underline">
              View all classrooms &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {classrooms.map((classroom, index) => {
              const Icon = CLASSROOM_TILE_ICONS[index % CLASSROOM_TILE_ICONS.length];
              return (
                <ExploreTile
                  key={classroom.id}
                  href={`/classrooms/${classroom.slug}`}
                  icon={<Icon className="h-14 w-14" />}
                  badge={classroom.category?.name ?? "Classroom"}
                  title={classroom.title}
                  description={classroom.description}
                  ctaLabel="View Classroom"
                  tools={[...classroom.tools, ...classroom.certs]}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Popular courses + learning paths */}
      {railCourses.length > 0 && (
        <section id="courses" className="mx-auto flex w-full max-w-7xl scroll-mt-20 flex-col gap-6 px-6 pt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">Popular courses</h2>
              <p className="mt-1 text-muted">
                {features.all_courses_free ? "Every course is free. Pick one and start today." : "Pick one and start today."}
              </p>
            </div>
            <Link href="/courses" className="text-sm font-semibold text-foreground hover:underline">
              All courses &rarr;
            </Link>
          </div>
          <CourseRail courses={railCourses} />

          {homeTracks.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface/60 p-5 sm:flex-row sm:items-center sm:gap-6">
              <span className="shrink-0 text-sm font-semibold text-foreground">Not sure where to start? Follow a path:</span>
              <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
                {homeTracks.map(({ title, icon, path }) => (
                  <Link
                    key={path.id}
                    href={`/learning-paths/${path.slug}`}
                    className="group flex items-center gap-3 rounded-xl border border-border bg-background px-3 py-2.5 transition-colors hover:border-foreground/30"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-foreground/5 text-foreground [&>svg]:h-5 [&>svg]:w-5">
                      {icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground group-hover:underline">{title}</span>
                      <span className="block text-xs text-muted">
                        {`${path.course_count} ${path.course_count === 1 ? "course" : "courses"}`}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Premium Career: after the first course rail, where it gets seen.
          (Falls back to here even if the rail is empty.) */}
      {premiumBlock}

      {/* Opt in to push notifications (asks only on click). */}
      <PushOptIn audience={isStudent ? "student" : "visitor"} className="mx-auto w-full max-w-7xl px-6 pt-12" />

      {/* Why learners pick us */}
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 pt-20">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">Why learners pick us</h2>
          <p className="mt-2 text-muted">You don&apos;t just watch. You build.</p>
        </div>
        <WhyPanels certificateCourse={heroCourse?.title} />
      </section>

      {/* Reviews (+ upcoming live sessions in live-training mode) */}
      <section id="reviews" className="mx-auto w-full max-w-7xl scroll-mt-20 px-6 pt-20">
        <ReviewGrid settings={trust} data={reviewData} />
        {events.length > 0 && (
          <div className="mt-10">
            <UpcomingEventsPanel events={events} />
          </div>
        )}
      </section>

      {/* Final CTA */}
      <section className="mx-auto w-full max-w-7xl px-6 py-20">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-surface px-6 py-14 text-center">
          <div className="pointer-events-none absolute -bottom-24 left-1/2 h-64 w-[600px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative flex flex-col items-center gap-4">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
              {session ? "Pick up where you left off" : "Start your first course today"}
            </h2>
            <p className="max-w-xl text-muted">
              {session
                ? "Your courses and progress are waiting in My Learning."
                : features.all_courses_free
                  ? "Create a free account in under a minute. No card needed."
                  : "Create an account in under a minute and enroll in a self-paced course."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href={session ? (isStudent ? "/student/my-courses" : "/courses") : "/signup"}
                className="rounded-lg bg-accent px-6 py-3 font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                {session ? (isStudent ? "Go to My Learning" : "Browse courses") : freeSignup ? "Sign up free" : "Sign up"}
              </Link>
              {live && (
                <Link href="/events" className="rounded-lg border border-border px-6 py-3 font-medium text-foreground transition-colors hover:bg-background">
                  See upcoming events
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
