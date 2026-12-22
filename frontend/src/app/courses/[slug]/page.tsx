import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { publicFetch, visitorFetchOrNotFound } from "@/lib/public-fetch";
import { getOptionalSession } from "@/lib/dal";
import { CourseCatalogDetail, EnrollmentCheck, Subscription, SubscriptionPlanDefinition } from "@/lib/types";
import { pageMetadata, courseJsonLd, breadcrumbJsonLd, JsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { BuyCourseButton } from "@/components/checkout/buy-course-button";
import { AddToCartButton } from "@/components/checkout/add-to-cart-button";
import { CategoryBadge } from "@/components/ui/category-badge";
import { TagChips } from "@/components/ui/tag-chips";
import { ToolBadges } from "@/components/ui/tool-badges";
import { ExpandAllButton } from "@/components/course-detail/expand-all-button";
import { ReviewStack } from "@/components/reviews/review-stack";
import { TalkToAdvisorCard } from "@/components/talk-to-advisor-card";
import { InstructorCard } from "@/components/brand/instructor-card";
import { getHomepageSettings } from "@/lib/homepage-settings";
import { formatCompactDuration, formatDuration } from "@/lib/format";
import {
  BeakerIcon,
  BroadcastIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  LayersIcon,
  LockIcon,
  PlayCircleIcon,
  QuizIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
  UsersIcon,
  TerminalIcon,
} from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";
import { loginHref } from "@/lib/next-path";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";
import { sectionEntries } from "@/lib/curriculum";
import { NotifyMeForm } from "@/components/course/notify-me-form";
import { CourseReviews } from "@/components/course/course-reviews";
import { CourseReviewPrompt } from "@/components/course/course-review-prompt";
import { CourseShareCard } from "@/components/course/course-share-card";
import type { MyCourseReviewState } from "@/lib/course-reviews";
import { ExpandableHtml } from "@/components/expandable-html";
import { EnrolledCourseView } from "@/components/course/enrolled-course-view";
import { isPracticeLab, LabKindIcon, PracticeBadge } from "@/components/lab-kind";
import { CourseCareerTeaser } from "@/components/career/course-career-teaser";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";
import type { PublicCourseCareer } from "@/lib/career";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import type { MockPracticeCard } from "@/lib/mock-tests";
import { PracticeCard } from "@/components/mock-tests/practice-card";
import { PremiumChoiceGate, type PremiumOffer } from "@/components/premium/premium-choice-gate";
import { itemSummary } from "@/lib/course-items";
import { courseProgress } from "@/components/lesson-viewer/study-bar";

/** A live old-style plan (Trial/Standard): ACTIVE and not past its end. */
function oldPlanLive(sub: Subscription | null): boolean {
  if (!sub || sub.plan === "PREMIUM" || sub.status !== "ACTIVE") return false;
  return !sub.current_period_end || new Date(sub.current_period_end).getTime() > new Date().getTime();
}

const FEATURES = [
  { icon: <BroadcastIcon />, label: "Live Instructor Sessions" },
  { icon: <BeakerIcon />, label: "Hands-on Labs & Projects" },
  { icon: <TrophyIcon />, label: "Certificate of Completion" },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await visitorFetchOrNotFound<CourseCatalogDetail>(`/api/catalog/courses/${slug}`);
  return pageMetadata({
    // Course editor > SEO tab overrides, falling back to the course's own copy.
    title: course.seo_title || course.title,
    description: course.seo_description || course.description,
    path: `/courses/${slug}`,
    // Generated preview with the title on it (opengraph-image.tsx); the
    // thumbnail itself is text-free.
    image: `/courses/${slug}/opengraph-image`,
    type: "article",
  });
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await visitorFetchOrNotFound<CourseCatalogDetail>(`/api/catalog/courses/${slug}`);
  const [session, features, trust] = await Promise.all([
    getOptionalSession(),
    getSiteFeatures(),
    getHomepageSettings(),
  ]);
  const live = features.live_training_enabled;

  let isEnrolled = false;
  let viaPremium = false;
  let subscription: Subscription | null = null;
  if (session && (session.role === "STUDENT" || session.role === "ADMIN")) {
    const [enrollment, mySubscription] = await Promise.all([
      apiFetch<EnrollmentCheck>(`/api/student/courses/${course.id}/enrollment`),
      apiFetch<Subscription | null>("/api/subscriptions/me"),
    ]);
    isEnrolled = enrollment.enrolled;
    viaPremium = enrollment.via_premium === true;
    subscription = mySubscription;
  }
  // Mirrors has_course_access() in backend/app/core/access.py: a live
  // subscription opens courses marked "Included in Premium". Premium comes
  // from the Premium status API (admin or a live pass, expiry checked); an
  // old Trial/Standard plan from the latest subscription row.
  const premiumStatus = session ? await getPremiumStatus() : null;
  const unlockedBySubscription =
    course.included_in_subscription && (Boolean(premiumStatus?.active) || oldPlanLive(subscription));
  const firstLessonId = course.sections[0]?.lessons[0]?.id;

  // Phase 2c/2d (Premium): skills + jobs teaser, and the course
  // completion upgrade moment. Hidden entirely while Premium is off.
  const [courseCareer, premium] = features.premium_enabled
    ? await Promise.all([
        publicFetch<PublicCourseCareer>(`/api/catalog/courses/${slug}/career`).catch(() => null),
        getPremiumStatus(),
      ])
    : [null, null];
  // shouldUpsell() is the rule; a logged-out visitor counts too if the
  // status call failed (nobody logged out has Premium). Only learners and
  // logged-out visitors can buy Premium, so instructors never see a prompt.
  const upsell =
    features.premium_enabled &&
    (!session || session.role === "STUDENT") &&
    (shouldUpsell(premium) || (!session && !premium?.active));
  // Lessons, labs and quizzes all count (P10-25).
  const progress = courseProgress(course);
  const courseFinished = progress.total > 0 && progress.done >= progress.total;
  const courseComplete = isEnrolled && courseFinished;
  // At most one upgrade prompt per page: the completion nudge wins over the
  // jobs overlay's button (the cards stay blurred).
  const completionNudge =
    courseComplete && upsell ? (
      <UpgradeNudge
        title="You finished this course: put it to work"
        perks={[
          "Add its skills to your CV in one click",
          "See the jobs it qualifies you for",
          "Practise the interview with an AI interviewer",
        ]}
        price={premium ? `${rupees(premium.monthly_price)} / 30 days` : undefined}
        from="course-complete"
      />
    ) : null;
  // Phase 2e: "Practice for <exam>" when the course is tied to a certification
  // with published mock tests; on completion it offers the readiness check.
  const practice = await apiFetch<MockPracticeCard | null>(`/api/mock-tests/for-course/${course.id}`).catch(() => null);
  const practiceCard =
    practice && (!session || session.role === "STUDENT" || session.role === "ADMIN") ? (
      <PracticeCard
        card={practice}
        variant={courseComplete && practice.latest_percent === null ? "complete" : "course"}
        signedIn={!!session}
        returnTo={`/courses/${slug}`}
      />
    ) : null;
  const careerTeaser = courseCareer ? (
    <CourseCareerTeaser career={courseCareer} locked={!premium?.active} showCta={upsell && !completionNudge} />
  ) : null;

  // Cheapest plan's price is shown on the "or subscribe" card so students can
  // compare it against the one-time price without leaving the page.
  let cheapestPlan: SubscriptionPlanDefinition | null = null;
  if (
    features.subscriptions_enabled &&
    !features.premium_enabled &&
    course.included_in_subscription &&
    !isEnrolled &&
    !unlockedBySubscription
  ) {
    const plans = await publicFetch<SubscriptionPlanDefinition[]>("/api/subscription-plans").catch(
      () => [] as SubscriptionPlanDefinition[],
    );
    // Exclude the free trial tier here -- "From INR 0" would be a misleading
    // comparison against the one-time price; the paid starting price is what
    // actually contrasts with "buy just this course".
    cheapestPlan =
      plans
        .filter((p) => Number(p.price) > 0)
        .sort((a, b) => Number(a.price) - Number(b.price))[0] ?? null;
  }

  const isFree = effectivePrice(course.price, features) === 0;
  // Phase 9a: Premium includes every course. Offer it next to the one-time
  // price, and ask once (pop-up) before someone buys just this course.
  const premiumOffer: PremiumOffer | null =
    upsell && premium && course.included_in_subscription && !isFree && !isEnrolled
      ? {
          monthly: rupees(premium.monthly_price),
          yearly: rupees(premium.yearly_price),
          courseCount: premium.course_count ?? 0,
          coursePrice: formatMoney(course.price, course.currency),
          courseTitle: course.title,
          href: "/premium?from=course-buy-dialog",
        }
      : null;
  const gateBuy = (node: React.ReactNode) =>
    premiumOffer ? <PremiumChoiceGate offer={premiumOffer}>{node}</PremiumChoiceGate> : node;
  const comingSoon = course.coming_soon === true;
  const heroFeatures = live
    ? FEATURES
    : [
        // Only claim labs/quizzes the course actually has.
        ...(course.labs.length > 0 ? [{ icon: <BeakerIcon />, label: "Hands-on labs" }] : []),
        ...(course.sections.some((s) => s.quizzes.length > 0) ? [{ icon: <QuizIcon />, label: "Quizzes" }] : []),
        { icon: <TrophyIcon />, label: "Certificate of completion" },
        { icon: <LockIcon />, label: "Lifetime access" },
      ];
  const totalLessons = course.sections.reduce((sum, s) => sum + s.lessons.length, 0);
  // Backend-computed sum of lesson + quiz + lab durations (see
  // CourseCatalogItem.from_course in backend/app/schemas/course.py).
  const duration = formatDuration(course.total_duration_seconds);
  const unassignedLabs = course.labs.filter((lab) => !lab.section_id);
  const gradient = "from-indigo-500 to-violet-600";

  const infoStrip: { icon: React.ReactNode; label: string; value: string }[] = [];
  if (duration) infoStrip.push({ icon: <ClockIcon />, label: "Duration", value: duration });
  infoStrip.push({
    icon: <LayersIcon />,
    label: "Curriculum",
    // Lessons, labs and quizzes (P10-26): labs and quizzes take real time too.
    value: [
      `${course.sections.length} section${course.sections.length === 1 ? "" : "s"}`,
      itemSummary({
        lessons: totalLessons,
        labs: course.labs.length,
        quizzes: course.sections.reduce((sum, s) => sum + s.quizzes.length, 0),
      }),
    ]
      .filter(Boolean)
      .join(" · "),
  });

  const enrolled = course.enrollment_count ?? 0;
  if (enrolled > 0) {
    infoStrip.push({
      icon: <UsersIcon />,
      label: "Enrolled",
      value: `${enrolled.toLocaleString("en-IN")} student${enrolled === 1 ? "" : "s"}`,
    });
  }

  const includesList: { icon: React.ReactNode; label: string }[] = [];
  // Coming-soon courses: what is planned, so the full outline reads as a real course before launch.
  const plannedStrip: { icon: React.ReactNode; label: string; value: string }[] = [];
  const videoLessons = course.sections.reduce((sum, s) => sum + s.lessons.filter((l) => l.type === "VIDEO").length, 0);
  const readings = totalLessons - videoLessons;
  const quizCount = course.sections.reduce((sum, s) => sum + s.quizzes.length, 0);
  const videoSeconds = course.sections.reduce(
    (sum, s) => sum + s.lessons.reduce((t, l) => t + (l.type === "VIDEO" ? (l.duration_seconds ?? 0) : 0), 0),
    0,
  );
  const lessonSeconds = course.sections.reduce(
    (sum, s) => sum + s.lessons.reduce((t, l) => t + (l.duration_seconds ?? 0), 0),
    0,
  );
  const labCount = course.labs.length;
  const questionCount = course.sections.reduce(
    (sum, s) => sum + s.quizzes.reduce((t, q) => t + q.question_count, 0),
    0,
  );
  if (comingSoon && totalLessons > 0) {
    // A coming-soon course lists its planned lessons (most aren't recorded yet), so don't call them readings.
    const time = lessonSeconds >= 1800 ? ` (about ${formatDuration(lessonSeconds)})` : "";
    includesList.push({ icon: <PlayCircleIcon />, label: `${totalLessons} lesson${totalLessons === 1 ? "" : "s"}${time}` });
  }
  if (!comingSoon && videoLessons > 0) {
    const hours = videoSeconds >= 1800 ? ` (${formatDuration(videoSeconds)})` : "";
    includesList.push({ icon: <PlayCircleIcon />, label: `${videoLessons} video lesson${videoLessons === 1 ? "" : "s"}${hours}` });
  }
  if (!comingSoon && readings > 0) {
    includesList.push({ icon: <LayersIcon />, label: `${readings} reading${readings === 1 ? "" : "s"}` });
  }
  const practiceLabs = course.labs.filter(isPracticeLab).length;
  const guidedLabs = course.labs.length - practiceLabs;
  if (guidedLabs > 0) {
    includesList.push({ icon: <BeakerIcon />, label: `${guidedLabs} guided hands-on lab${guidedLabs === 1 ? "" : "s"}` });
  }
  if (practiceLabs > 0) {
    includesList.push({
      icon: <TerminalIcon />,
      label: `${practiceLabs} in-browser practice lab${practiceLabs === 1 ? "" : "s"} (no setup)`,
    });
  }
  if (quizCount > 0) {
    const questions = questionCount > 0 ? ` (${questionCount} questions)` : "";
    includesList.push({ icon: <QuizIcon />, label: `${quizCount} quiz${quizCount === 1 ? "" : "zes"}${questions}` });
  }
  if (course.reference_documents.length > 0) {
    includesList.push({
      icon: <LayersIcon />,
      label: `${course.reference_documents.length} reference document${course.reference_documents.length === 1 ? "" : "s"}`,
    });
  }
  if (comingSoon && totalLessons > 0) {
    plannedStrip.push({
      icon: <LayersIcon />,
      label: "Curriculum",
      value: `${course.sections.length} section${course.sections.length === 1 ? "" : "s"} · ${totalLessons} lesson${totalLessons === 1 ? "" : "s"}`,
    });
    if (duration) plannedStrip.push({ icon: <ClockIcon />, label: "Planned length", value: `About ${duration}` });
    if (labCount > 0) {
      plannedStrip.push({ icon: <BeakerIcon />, label: "Hands-on", value: `${labCount} lab${labCount === 1 ? "" : "s"}` });
    }
    if (quizCount > 0) {
      plannedStrip.push({
        icon: <QuizIcon />,
        label: "Quizzes",
        value: `${quizCount} · ${questionCount} question${questionCount === 1 ? "" : "s"}`,
      });
    }
  }
  // Extra bullets from the course editor (Course details > This course includes).
  for (const extra of course.includes ?? []) {
    includesList.push({ icon: <CheckCircleIcon />, label: extra });
  }
  includesList.push({ icon: <TrophyIcon />, label: "Certificate of completion" });
  includesList.push({ icon: <LockIcon />, label: "Lifetime access" });

  // Students who already have the course see just its title, their progress
  // and the curriculum; the rest of this page is for deciding to enroll.
  // Admins/instructors keep the full page so they can review it.
  // The right-hand sidebar (enroll / "Go to course", what's included,
  // instructor). Shared by the full page and the enrolled view.
  const sidebar = (
    <aside
      id="enroll"
      className="flex h-fit scroll-mt-20 flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:sticky lg:top-20"
    >
      {course.thumbnail_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={course.thumbnail_url}
          alt={course.title}
          className="hidden aspect-video w-full rounded-lg object-cover lg:block"
        />
      ) : (
        <div className={`hidden aspect-video w-full items-center justify-center rounded-lg bg-gradient-to-br lg:flex ${gradient}`}>
          <PlayCircleIcon className="h-10 w-10 text-white/70" />
        </div>
      )}

      {comingSoon ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
            Coming soon
          </p>
          <p className="text-sm text-foreground">This course isn&apos;t available yet. Get notified when it launches.</p>
          <NotifyMeForm
            slug={slug}
            loggedIn={!!session}
            title={course.title}
            shareUrl={`${getSiteUrl()}/courses/${slug}`}
          />
        </div>
      ) : isEnrolled ? (
        <>
          <p className="rounded-md bg-accent/10 px-3 py-2 text-center text-xs font-medium text-accent">
            You own this course
          </p>
          <Link
            href="/student/my-courses"
            className="block rounded-md bg-accent px-4 py-2 text-center text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Go to course
          </Link>
        </>
      ) : unlockedBySubscription ? (
        <>
          <p className="rounded-md bg-accent/10 px-3 py-2 text-center text-xs font-medium text-accent">
            Included in your {premiumStatus?.active ? "Premium" : "Standard"} plan
          </p>
          {firstLessonId && (
            <Link
              href={`/courses/${slug}/lessons/${firstLessonId}`}
              className="block rounded-md bg-accent px-4 py-2 text-center text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Start learning
            </Link>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          {viaPremium && features.premium_enabled && (
            <div className="flex flex-col gap-2 rounded-lg border border-accent/40 bg-accent/5 p-3">
              <p className="text-sm font-medium text-foreground">Your Premium has ended</p>
              <p className="text-xs text-muted">
                Renew to pick up where you left off (your progress is saved), or buy this course to keep it for good.
              </p>
              <Link
                href="/premium?from=course-renew"
                className="block rounded-md bg-accent px-4 py-2 text-center text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Renew Premium
              </Link>
            </div>
          )}
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isFree ? "Free course" : "Buy just this course"}
            </p>
            <p className="text-2xl font-bold text-foreground">
              {isFree ? "Free" : formatMoney(course.price, course.currency)}
            </p>
            <p className="text-xs text-muted">
              {isFree ? "Enroll at no cost · lifetime access" : "One-time purchase · yours forever"}
            </p>
            {!session ? (
              <Link
                href={loginHref(`/courses/${slug}`)}
                className="block rounded-md bg-accent px-4 py-2 text-center text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                {isFree ? "Log in to enroll for free" : "Log in to enroll"}
              </Link>
            ) : (
              gateBuy(
                <>
                  <BuyCourseButton
                    courseId={course.id}
                    courseTitle={course.title}
                    isFree={isFree}
                  />
                  {!isFree && <AddToCartButton target={{ courseId: course.id }} />}
                </>,
              )
            )}
          </div>

          {upsell && premium && course.included_in_subscription && !isFree && (
            <>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-semibold text-muted">OR</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="flex flex-col gap-2 rounded-lg border border-accent/30 bg-accent/5 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">Every course with Premium</p>
                <p className="text-lg font-bold text-foreground">
                  {rupees(premium.monthly_price)}
                  <span className="text-xs font-normal text-muted"> / month</span>
                </p>
                <p className="text-xs text-muted">
                  {(premium.course_count ?? 0) > 1 ? `All ${premium.course_count} courses` : "Every course"}, plus mock
                  tests, jobs, CV tools and AI interviews · or {rupees(premium.yearly_price)} a year
                </p>
                <Link
                  href="/premium?from=course-premium"
                  className="block w-full rounded-md border border-accent px-4 py-2 text-center text-sm font-medium text-accent transition-colors hover:bg-accent/10"
                >
                  See Premium
                </Link>
              </div>
            </>
          )}

          {!isFree && course.included_in_subscription && cheapestPlan && (
            <>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-semibold text-muted">OR</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="flex flex-col gap-2 rounded-lg border border-accent/30 bg-accent/5 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                  Unlock with a subscription
                </p>
                <p className="text-sm text-foreground">Full catalog access, not just this course</p>
                <p className="text-lg font-bold text-foreground">
                  From {formatMoney(cheapestPlan.price, cheapestPlan.currency)}
                  <span className="text-xs font-normal text-muted"> /month</span>
                </p>
                <Link
                  href="/pricing"
                  className="block w-full rounded-md border border-accent px-4 py-2 text-center text-sm font-medium text-accent transition-colors hover:bg-accent/10"
                >
                  View subscription plans
                </Link>
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">This course includes</p>
        {includesList.map((item, i) => (
          <div key={i} className="flex items-center gap-2 text-sm text-foreground">
            <span className="shrink-0 text-accent">{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </div>
        ))}
      </div>

      <InstructorCard settings={trust} variant="card" />

      <TalkToAdvisorCard variant="inline" />
    </aside>
  );

  if (session?.role === "STUDENT" && (isEnrolled || unlockedBySubscription) && !comingSoon) {
    // P5-09: once every lesson is done, ask for a rating and short review
    // (or show the one they gave). The backend re-checks completion.
    const finished = courseFinished;
    // A certificate earned under the older lessons-only rule still allows a review, so ask the backend
    // once the learner has finished or has done anything at all.
    const myReview = finished || progress.done > 0
      ? await apiFetch<MyCourseReviewState>(`/api/student/courses/${course.id}/review`).catch(() => null)
      : null;
    const reviewPrompt = myReview?.eligible ? (
      <CourseReviewPrompt
        courseId={course.id}
        slug={slug}
        title={course.title}
        shareUrl={`${getSiteUrl()}/courses/${slug}`}
        initial={myReview.review}
      />
    ) : null;
    return (
      <EnrolledCourseView
        course={course}
        slug={slug}
        sidebar={sidebar}
        extra={
          reviewPrompt || completionNudge || careerTeaser || practiceCard ? (
            <>
              {reviewPrompt}
              {courseComplete && practiceCard}
              {completionNudge}
              {careerTeaser}
              {!courseComplete && practiceCard}
            </>
          ) : null
        }
      />
    );
  }

  return (
    <main className="flex-1 bg-background">
      <JsonLd data={courseJsonLd(getSiteUrl(), isFree ? { ...course, price: 0 } : course)} />
      <JsonLd
        data={breadcrumbJsonLd(getSiteUrl(), [
          { name: "Home", path: "/" },
          { name: "Courses", path: "/courses" },
          { name: course.title, path: `/courses/${slug}` },
        ])}
      />
      <div className="mx-auto w-full max-w-7xl px-6 py-10">
        <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href="/courses" className="hover:text-foreground">
            Courses
          </Link>
          {course.category && (
            <>
              <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
              <Link href={`/courses?category_id=${course.category.id}`} className="hover:text-foreground">
                {course.category.name}
              </Link>
            </>
          )}
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-foreground">{course.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-6">
            <div className={`flex flex-col gap-3 rounded-2xl bg-gradient-to-br ${gradient} p-5 text-white shadow-sm sm:gap-4 sm:p-8`}>
              <div className="flex flex-wrap items-center gap-2">
                {comingSoon && (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-sky-700">Coming soon</span>
                )}
                <CategoryBadge category={course.category} variant="on-color" />
                <TagChips tags={course.tags} variant="on-color" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">{course.title}</h1>
              {course.description && (
                <ExpandableHtml
                  html={course.description}
                  className="prose prose-invert max-w-none text-white/85"
                  buttonClassName="text-white"
                />
              )}
              <div className="sm:mt-2">
                <InstructorCard settings={trust} variant="byline" />
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-white/20 pt-3 text-xs sm:mt-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-3 sm:pt-4 sm:text-sm">
                {heroFeatures.map((f) => (
                  <span key={f.label} className="flex items-center gap-2 text-white/90">
                    <span className="text-white">{f.icon}</span>
                    {f.label}
                  </span>
                ))}
              </div>
            </div>

            {completionNudge}
            {careerTeaser}
            {practiceCard}

            {course.highlights.length > 0 && (
              <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                    <StarIcon className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-semibold text-foreground">Highlights</h2>
                </div>
                <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                  {course.highlights.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
                      <StarIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {practiceLabs > 0 && (
              <section className="flex items-start gap-3 rounded-xl border border-accent/40 bg-accent/10 p-4 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <TerminalIcon className="h-5 w-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-semibold text-foreground">
                    Includes {practiceLabs} in-browser practice lab{practiceLabs === 1 ? "" : "s"}
                  </h2>
                  <p className="text-sm text-foreground/80">
                    Practise in a realistic terminal right on this page, with step-by-step checks and instant feedback.
                    Nothing to install and no extra account needed.
                    {guidedLabs > 0 && " Then do the guided labs on the real tools."}
                  </p>
                </div>
              </section>
            )}

            {!comingSoon && infoStrip.length > 0 && (
              <div
                className="grid gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm sm:p-4"
                style={{ gridTemplateColumns: `repeat(${infoStrip.length}, minmax(0, 1fr))` }}
              >
                {infoStrip.map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent sm:flex">
                      {item.icon}
                    </span>
                    <div className="flex flex-col leading-tight">
                      <span className="text-xs text-muted">{item.label}</span>
                      <span className="text-sm font-semibold text-foreground">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {comingSoon && plannedStrip.length > 0 && (
              <section
                aria-label="What the course will include"
                className={`grid grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm sm:p-4 ${
                  plannedStrip.length >= 4 ? "sm:grid-cols-4" : plannedStrip.length === 3 ? "sm:grid-cols-3" : ""
                }`}
              >
                {plannedStrip.map((item) => (
                  <div key={item.label} className="flex min-w-0 items-center gap-3">
                    <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent sm:flex">
                      {item.icon}
                    </span>
                    <div className="flex min-w-0 flex-col leading-tight">
                      <span className="text-xs text-muted">{item.label}</span>
                      <span className="text-sm font-semibold text-foreground">{item.value}</span>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {(course.tools.length > 0 || course.certs.length > 0) && (
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:flex-row sm:gap-8">
                {course.tools.length > 0 && (
                  <div className="flex flex-1 flex-col gap-2">
                    <span className="text-sm font-semibold text-foreground">Tools you&apos;ll learn</span>
                    <ToolBadges tools={course.tools} />
                  </div>
                )}
                {course.certs.length > 0 && (
                  <div className="flex flex-1 flex-col gap-2">
                    <span className="text-sm font-semibold text-foreground">Prepares you for</span>
                    <ToolBadges tools={course.certs} />
                  </div>
                )}
              </div>
            )}

            {(course.who_this_is_for.length > 0 || course.prerequisites.length > 0) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {course.who_this_is_for.length > 0 && (
                  <section className="flex flex-col gap-3 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                        <UsersIcon className="h-4 w-4" />
                      </span>
                      <h2 className="text-sm font-semibold text-foreground">Who this is for</h2>
                    </div>
                    <ul className="flex flex-col gap-2.5">
                      {course.who_this_is_for.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {course.prerequisites.length > 0 && (
                  <section className="flex flex-col gap-3 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                        <ShieldCheckIcon className="h-4 w-4" />
                      </span>
                      <h2 className="text-sm font-semibold text-foreground">Prerequisites</h2>
                    </div>
                    <ul className="flex flex-col gap-2.5">
                      {course.prerequisites.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {course.learning_outcomes.length > 0 && (
              <section className="flex flex-col gap-4 overflow-hidden rounded-xl border border-accent/25 bg-gradient-to-br from-accent/[0.07] via-surface to-surface p-5 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                    <SparkleIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Learning outcomes</h2>
                    <p className="text-xs text-muted">What you&apos;ll be able to do by the end</p>
                  </div>
                </div>
                <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                  {course.learning_outcomes.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
                      <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {comingSoon && course.sections.length === 0 ? (
              <section className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-surface p-5">
                <h2 className="text-lg font-semibold text-foreground">Course Content</h2>
                <p className="text-sm text-muted">
                  This course is still being built. Join the waitlist and we&apos;ll let you know as soon as it
                  launches.
                </p>
              </section>
            ) : (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-foreground">Course Content</h2>
                {course.sections.length > 1 && <ExpandAllButton />}
              </div>
              {comingSoon && (
                <p className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-sm text-foreground/85">
                  Here&apos;s what the course will cover. Lessons and labs open when it launches:{" "}
                  <a href="#enroll" className="font-semibold text-accent hover:underline">
                    get notified
                  </a>
                  .
                </p>
              )}
              <div className="flex flex-col gap-2">
                {course.sections.map((section, index) => {
                  const sectionLabs = course.labs.filter((lab) => lab.section_id === section.id);
                  const rowCount = section.lessons.length + section.quizzes.length + sectionLabs.length;
                  return (
                    <details
                      key={section.id}
                      data-curriculum-section
                      open={index === 0}
                      className="group overflow-hidden rounded-lg border border-border bg-surface"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                        <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                          <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                          <span className="truncate">{section.title}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted">
                          <span className="sm:hidden">
                            {rowCount} item{rowCount === 1 ? "" : "s"}
                          </span>
                          <span className="hidden sm:inline">
                            {[
                              `${section.lessons.length} lesson${section.lessons.length === 1 ? "" : "s"}`,
                              sectionLabs.length > 0 && `${sectionLabs.length} lab${sectionLabs.length === 1 ? "" : "s"}`,
                              section.quizzes.length > 0 && `${section.quizzes.length} quiz${section.quizzes.length === 1 ? "" : "zes"}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                      </summary>
                      <ul className="flex flex-col divide-y divide-border border-t border-border">
                        {sectionEntries(section, course.labs).map((entry) => {
                          const href =
                            entry.kind === "lesson"
                              ? `/courses/${slug}/lessons/${entry.item.id}`
                              : entry.kind === "quiz"
                                ? `/courses/${slug}/quizzes/${entry.item.id}`
                                : `/courses/${slug}/labs/${entry.item.id}`;
                          return (
                            <li key={`${entry.kind}-${entry.item.id}`}>
                              <Link
                                href={comingSoon ? "#enroll" : href}
                                className="flex items-center justify-between gap-2 px-4 py-2.5 pl-7 text-sm text-foreground hover:bg-background/60"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  {entry.kind === "lesson" ? (
                                    entry.item.type === "VIDEO" ? (
                                      <PlayCircleIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                                    ) : (
                                      <LayersIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                                    )
                                  ) : entry.kind === "quiz" ? (
                                    <QuizIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                                  ) : (
                                    <LabKindIcon lab={entry.item} className="h-3.5 w-3.5 shrink-0 text-muted" />
                                  )}
                                  <span className="min-w-0 truncate">
                                    {entry.item.title}
                                    {entry.kind === "quiz" && (
                                      <span className="text-xs text-muted"> ({entry.item.question_count} Q)</span>
                                    )}
                                  </span>
                                  {entry.kind === "lab" && isPracticeLab(entry.item) && <PracticeBadge />}
                                </span>
                                <span className="flex shrink-0 items-center gap-2">
                                  {entry.kind !== "quiz" && entry.item.duration_seconds ? (
                                    <span className="text-xs tabular-nums text-muted">
                                      {formatCompactDuration(entry.item.duration_seconds)}
                                    </span>
                                  ) : null}
                                  {entry.item.is_preview ? (
                                    <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                                      Free preview
                                    </span>
                                  ) : (
                                    <LockIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                                  )}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  );
                })}
              </div>
            </section>
            )}

            {unassignedLabs.length > 0 && (
              <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">Additional Labs</h2>
                <ul className="flex flex-col divide-y divide-border">
                  {unassignedLabs.map((lab) => (
                    <li key={lab.id}>
                      <Link
                        href={comingSoon ? "#enroll" : `/courses/${slug}/labs/${lab.id}`}
                        className="flex items-center justify-between gap-2 py-2 text-sm text-foreground hover:text-accent"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <LabKindIcon lab={lab} className="h-3.5 w-3.5 shrink-0 text-muted" />
                          {lab.title}
                          {isPracticeLab(lab) && <PracticeBadge />}
                        </span>
                        {lab.is_preview ? (
                          <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                            Free preview
                          </span>
                        ) : (
                          <LockIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {course.reference_documents.length > 0 && (
              <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">Reference Documents</h2>
                <ul className="flex flex-col divide-y divide-border">
                  {course.reference_documents.map((doc) => (
                    <li key={doc.id} className="py-2 text-sm text-foreground">
                      {doc.title}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* P5-09 / P5-07: this course's own approved reviews, then sharing. */}
            <CourseReviews slug={slug} />
            <CourseShareCard slug={slug} title={course.title} comingSoon={comingSoon} />

            {trust.show_testimonials && <ReviewStack limit={3} minRating={4} title={trust.testimonials_heading} />}
          </div>

          {sidebar}
        </div>

        {live && (
        <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-foreground">Not sure if this course is right for you?</h2>
          <p className="max-w-md text-sm text-muted">
            Talk to our training experts and get personalized guidance.
          </p>
          <Link
            href="/talk-to-advisor"
            className="rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Talk to Advisor
          </Link>
        </div>
        )}
      </div>
      {/* Phones: the sidebar's enroll box sits below the whole curriculum, so
          keep the price and the main action pinned to the bottom of the screen. */}
      <div
        id="mobile-enroll-bar"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.15)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{course.title}</p>
            <p className="text-lg font-bold leading-tight text-foreground">
              {comingSoon
                ? "Coming soon"
                : isEnrolled || unlockedBySubscription
                ? "You have access"
                : isFree
                  ? "Free"
                  : formatMoney(course.price, course.currency)}
            </p>
          </div>
          <div className="w-44 shrink-0">
            {comingSoon ? (
              <a
                href="#enroll"
                className="block rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
              >
                Notify me
              </a>
            ) : isEnrolled ? (
              <Link
                href={firstLessonId ? `/courses/${slug}/lessons/${firstLessonId}` : "/student/my-courses"}
                className="block rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
              >
                Go to course
              </Link>
            ) : unlockedBySubscription ? (
              <Link
                href={firstLessonId ? `/courses/${slug}/lessons/${firstLessonId}` : "/student/my-courses"}
                className="block rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
              >
                Start learning
              </Link>
            ) : !session ? (
              <Link
                href={loginHref(`/courses/${slug}`)}
                className="block rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
              >
                {isFree ? "Enroll for free" : "Log in to enroll"}
              </Link>
            ) : (
              gateBuy(<BuyCourseButton courseId={course.id} courseTitle={course.title} isFree={isFree} />)
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
