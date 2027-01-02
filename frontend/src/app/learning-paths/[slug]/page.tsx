import { UsersIcon } from "@/components/ui/icons";
import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { publicFetch, visitorFetchOrNotFound } from "@/lib/public-fetch";
import { getOptionalSession } from "@/lib/dal";
import type { TrackApiKind } from "@/lib/student-tracks";
import { StartTrackButton } from "@/components/student/start-track-button";
import { PathJobsSection, getPathJobs, hasPathJobs } from "@/components/career/path-jobs";
import { getPremiumStatus, shouldUpsell } from "@/lib/premium-status";
import {
  Leaderboard,
  LearningPathCatalogDetail,
  LearningPathCourseCatalogItem,
  MilestoneStudent,
  SubscriptionPlanDefinition,
  Tool,
} from "@/lib/types";
import { pageMetadata, learningPathSeo } from "@/lib/seo";
import { formatDuration } from "@/lib/format";
import { formatMoney } from "@/lib/format-money";
import { loginHref } from "@/lib/next-path";
import { getSiteUrl } from "@/lib/site-url";
import { effectivePrice, getSiteFeatures, requireCoursesVisible } from "@/lib/site-features";
import { ProgressRing } from "@/components/ui/progress-ring";
import { ChevronRightIcon, TrophyIcon } from "@/components/ui/icons";
import { PathTabs } from "@/components/learning-path/path-tabs";
import { CopyLinkButton } from "@/components/learning-path/copy-link-button";
import { SectionNav, SectionNavItem } from "@/components/learning-path/section-nav";
import { FaqAccordion } from "@/components/learning-path/faq-accordion";
import { PathBuyCard } from "@/components/learning-path/path-buy-card";
import { NotifyMeButton } from "@/components/learning-path/notify-me-button";
import {
  BTN_GHOST,
  BTN_PRIMARY,
  BookIcon,
  CARD,
  CertLogo,
  CheckIcon,
  ClockIcon,
  CourseCover,
  EYEBROW,
  MedalIcon,
  PlayIcon,
  SECTION,
} from "@/components/learning-path/page-ui";
import {
  HERO_BAND,
  NEUTRAL_CHIP,
  PROVIDER_NAMES,
  Provider,
  SOON_BADGE,
  SUCCESS_BADGE,
  SUCCESS_TEXT,
  certProvider,
  groupByStage,
  levelRange,
  plural,
  prepCourseFor,
} from "@/components/learning-path/path-helpers";
import { courseDone, courseTotals, itemPercent, itemSummary, totalItems } from "@/lib/course-items";

type CourseProgress = { status: "complete" | "in_progress" | "not_started"; percent: number };

/** Lessons, labs and quizzes all count (P10-25). */
function courseProgress(course: LearningPathCourseCatalogItem): CourseProgress | null {
  const done = courseDone(course);
  if (done === null) return null;
  const total = courseTotals(course);
  const doneN = totalItems(done);
  const totalN = totalItems(total);
  if (totalN === 0 || doneN === 0) return { status: "not_started", percent: 0 };
  if (doneN >= totalN) return { status: "complete", percent: 100 };
  return { status: "in_progress", percent: itemPercent(done, total) };
}

function certSubline(cert: Tool, prefix = ""): string | null {
  const parts = [cert.exam_code ? `${prefix}${cert.exam_code}` : null, cert.level || null].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

// --- Page ---

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const path = await visitorFetchOrNotFound<LearningPathCatalogDetail>(`/api/catalog/learning-paths/${slug}`);
  const seo = learningPathSeo(path);
  return pageMetadata({
    title: seo.title,
    description: seo.description,
    path: `/learning-paths/${slug}`,
    // Generated preview with the title on it (opengraph-image.tsx).
    image: `/learning-paths/${slug}/opengraph-image`,
  });
}

export default async function LearningPathDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireCoursesVisible(); // P6-22
  const features = await getSiteFeatures();
  const { slug } = await params;
  const [path, session, pathJobs] = await Promise.all([
    visitorFetchOrNotFound<LearningPathCatalogDetail>(`/api/catalog/learning-paths/${slug}`),
    getOptionalSession(),
    getPathJobs("learning-paths", slug),
  ]);
  // PATH-08: one Premium line under the matching jobs, for visitors and learners
  // without Premium (this page shows no other upgrade prompt).
  const jobsUpsell =
    (pathJobs?.job_count ?? 0) > 0 &&
    (!session || session.role === "STUDENT") &&
    shouldUpsell(await getPremiumStatus());

  const canSeeGamification = session !== null && (session.role === "STUDENT" || session.role === "ADMIN");
  const [milestones, leaderboard] = canSeeGamification
    ? await Promise.all([
        apiFetch<MilestoneStudent[]>("/api/student/milestones"),
        apiFetch<Leaderboard>("/api/leaderboard?window=all_time"),
      ])
    : [[] as MilestoneStudent[], null as Leaderboard | null];
  const pathMilestones = milestones.filter(
    (m) => m.trigger_type === "LEARNING_PATH_COMPLETED" && (m.learning_path_id === path.id || m.learning_path_id === null),
  );

  const isFree = (c: LearningPathCourseCatalogItem) => effectivePrice(c.price, features) === 0;

  // Coming-soon courses are listed in order but don't count toward totals,
  // progress or "start here" -- they can't be taken yet.
  const available = path.courses.filter((c) => !c.coming_soon);
  const comingSoonCount = path.courses.length - available.length;
  const allItems = available.reduce((sum, c) => sum + totalItems(courseTotals(c)), 0);
  const availableDuration = formatDuration(available.reduce((sum, c) => sum + c.total_duration_seconds, 0));
  const labCount = available.reduce((sum, c) => sum + c.lab_count, 0);
  const quizCount = available.reduce((sum, c) => sum + c.quiz_count, 0);
  const certificateCourses = path.courses.filter((c) => c.certificate_enabled).length;

  const progressByCourse = new Map(
    available.map((c) => [c.id, courseProgress(c)]),
  );
  const loggedIn = session !== null;
  const hasProgressCard = loggedIn && available.length > 0;
  const doneItems = available.reduce((sum, c) => sum + totalItems(courseDone(c) ?? { lessons: 0, labs: 0, quizzes: 0 }), 0);
  const overallPercent = hasProgressCard && allItems > 0 ? Math.round((doneItems / allItems) * 100) : 0;
  const progressValues = [...progressByCourse.values()];
  const completedCourses = progressValues.filter((p) => p?.status === "complete").length;
  const inProgressCourses = progressValues.filter((p) => p?.status === "in_progress").length;
  const notStartedCourses = available.length - completedCourses - inProgressCourses;
  const isCareerTrack = path.kind === "CAREER_TRACK";
  // "Start this track": a track is the learner's only after they start it.
  const trackKind: TrackApiKind = path.kind === "CAREER_TRACK" ? "career_track" : "learning_path";
  const trackState =
    session && (session.role === "STUDENT" || session.role === "ADMIN")
      ? await apiFetch<{ started: boolean }>(`/api/student/tracks/${trackKind}/${encodeURIComponent(slug)}`).catch(() => null)
      : null;
  // Instructors can't follow tracks (the API is for learners), so no button for them.
  const canStartTrack = !session || session.role === "STUDENT" || session.role === "ADMIN";
  // Keyed on the server value: the phone and desktop copies both reset after a refresh.
  const startTrack = canStartTrack && (
    <StartTrackButton
      key={String(Boolean(trackState?.started))}
      kind={trackKind}
      slug={slug}
      started={Boolean(trackState?.started)}
      signInHref={session ? undefined : `/login?next=${encodeURIComponent(`/learning-paths/${slug}`)}`}
    />
  );

  const noun = isCareerTrack ? "track" : "path";

  // --- Primary call to action ---
  const nextCourse =
    available.find((c) => progressByCourse.get(c.id)?.status === "in_progress") ??
    available.find((c) => progressByCourse.get(c.id)?.status !== "complete") ??
    available[0];
  const hasStarted = doneItems > 0;
  const anyFreeAvailable = available.some(isFree);
  let primaryCta: { href: string; label: string; short: string } | null = null;
  if (!loggedIn) {
    primaryCta = {
      href: "/signup",
      label: anyFreeAvailable ? "Sign up free to start" : "Sign up to start",
      short: anyFreeAvailable ? "Sign up free" : "Sign up",
    };
  } else if (nextCourse) {
    primaryCta = hasStarted
      ? { href: `/courses/${nextCourse.slug}`, label: "Continue", short: "Continue" }
      : { href: `/courses/${nextCourse.slug}`, label: `Start learning ${noun}`, short: "Start" };
  }
  const previewCourse = available.find((c) => c.preview_lesson_id);
  const previewHref = previewCourse
    ? `/courses/${previewCourse.slug}/lessons/${previewCourse.preview_lesson_id}`
    : null;

  // --- Price card ---
  const nonFreeCourses = path.courses.filter((c) => !isFree(c));
  let plan: SubscriptionPlanDefinition | null = null;
  if (features.subscriptions_enabled && nonFreeCourses.some((c) => c.included_in_subscription)) {
    const plans = await publicFetch<SubscriptionPlanDefinition[]>("/api/subscription-plans").catch(
      () => [] as SubscriptionPlanDefinition[],
    );
    plan = plans.filter((p) => Number(p.price) > 0).sort((a, b) => Number(a.price) - Number(b.price))[0] ?? null;
  }
  const firstAvailable = available[0];
  const firstNumber = firstAvailable ? path.courses.indexOf(firstAvailable) + 1 : 0;
  let priceHeadline: string;
  let priceSub: string | null = null;
  let barSub: string | null = null;
  if (!firstAvailable) {
    priceHeadline = "Coming soon";
    priceSub = `${plural(path.courses.length, "course")} on the way`;
    barSub = priceSub;
  } else if (isFree(firstAvailable)) {
    const allFree = comingSoonCount === 0 && nonFreeCourses.length === 0;
    priceHeadline = allFree ? "Free" : "Free to start";
    if (allFree) {
      priceSub = path.courses.length === 1 ? "This course is free" : `All ${path.courses.length} courses are free`;
      barSub = priceSub;
    } else {
      const lead = `Course ${firstNumber} is free`;
      if (plan && nonFreeCourses.some((c) => c.included_in_subscription)) priceSub = `${lead} · full ${noun} with ${plan.name}`;
      else if (comingSoonCount > 0) priceSub = `${lead} · ${comingSoonCount} more coming`;
      else priceSub = `${lead} · other courses sold separately`;
      barSub =
        comingSoonCount > 0
          ? `Course ${firstNumber} free · ${comingSoonCount} more coming`
          : priceSub.replace(" is free", " free");
    }
  } else {
    priceHeadline = formatMoney(firstAvailable.price, firstAvailable.currency);
    priceSub =
      plan && firstAvailable.included_in_subscription
        ? `Course ${firstNumber} · or every course with ${plan.name}`
        : `Course ${firstNumber}${available.length > 1 ? " · other courses priced separately" : ""}`;
    barSub = priceSub;
  }

  // The whole path in one payment (CP-02) takes over the price wording.
  const offer = path.offer ?? null;
  const buying = offer !== null && offer.state === "buy";
  if (buying) {
    priceHeadline = formatMoney(offer.payable, offer.currency);
    priceSub = null;
    barSub = "Whole path · one payment";
  } else if (offer) {
    priceHeadline = offer.state === "claim" ? formatMoney(0, offer.currency) : "Yours";
  }
  // The hero (and the bottom bar on phones) leads to the buy card until the learner has started.
  const barBuys = buying && canStartTrack && !hasStarted;

  const includes: string[] = [];
  if (path.courses.length > 0) {
    includes.push(
      comingSoonCount > 0 && path.courses.length > 1
        ? `${plural(path.courses.length, "course")}, released one by one`
        : plural(path.courses.length, "course"),
    );
  }
  if (labCount > 0) includes.push(plural(labCount, "hands-on lab"));
  if (quizCount > 0) includes.push(plural(quizCount, "practice quiz", "practice quizzes"));
  if (certificateCourses > 0) {
    includes.push(certificateCourses === path.courses.length ? "Certificate for each course" : "Course completion certificates");
  }
  includes.push(path.milestones.length > 0 ? "Milestones and leaderboard" : "Points on the leaderboard");

  const learners = path.learner_count ?? 0;
  // learner_count is the distinct learners of the path's courses, not people
  // who started the track, so say so (a big single course can dominate it).
  const learnersLabel =
    path.courses.length > 1
      ? `${learners === 1 ? "learner" : "learners"} in these courses`
      : `${learners === 1 ? "student" : "students"} enrolled`;

  // --- Hero data ---
  const certProviders = [
    ...new Set(
      path.certs
        .map(certProvider)
        .filter((p): p is Exclude<Provider, "OTHER"> => p !== "OTHER")
        .map((p) => PROVIDER_NAMES[p]),
    ),
  ];
  const phoneLogos = [...new Map(path.certs.map((c) => [certProvider(c), c])).values()].slice(0, 3);
  const levels = levelRange(path.certs);
  const chips = [path.category?.name, ...path.tags.slice(0, 2).map((t) => t.name)].filter(
    (v, i, all): v is string => !!v && all.indexOf(v) === i,
  );

  const siteUrl = getSiteUrl();
  const shareUrl = `${siteUrl}/learning-paths/${path.slug}`;
  const shareLabel = shareUrl.replace(/^https?:\/\//, "");

  // --- Sections present (empty ones are hidden) ---
  const hasOverview = path.outcomes.length > 0 || !!path.audience || !!path.prerequisites;
  const hasRoadmap = path.courses.length > 0;
  const hasCerts = path.certs.length > 0;
  const hasFaq = path.faqs.length > 0;
  const navAll: (SectionNavItem & { show: boolean })[] = [
    { id: "overview", label: "Overview", show: hasOverview },
    { id: "roadmap", label: "Roadmap", show: hasRoadmap },
    { id: "certs", label: "Certifications", show: hasCerts },
    { id: "jobs", label: "Jobs", show: hasPathJobs(pathJobs) },
    { id: "progress", label: "Milestones & leaderboard", show: true },
    { id: "faq", label: "FAQ", show: hasFaq },
  ];
  const navItems = navAll.filter((i) => i.show).map(({ id, label }) => ({ id, label }));
  // Phones put the roadmap first (mockup LearningPathMobile.dc.html).
  const mobileNavItems = [
    ...navItems.filter((i) => i.id === "roadmap"),
    ...navItems.filter((i) => i.id !== "roadmap"),
  ];

  const stageGroups = groupByStage(path.courses);

  // --- Course row pieces ---
  function courseMeta(course: LearningPathCourseCatalogItem): string {
    const parts: (string | null | undefined)[] = [course.instructor_display_name];
    if (course.coming_soon) {
      const cert = path.certs.find((c) => prepCourseFor(c, path.courses)?.id === course.id);
      parts.push(cert?.level);
    } else {
      parts.push(formatDuration(course.total_duration_seconds), itemSummary(courseTotals(course)) || plural(course.lesson_count, "lesson"));
    }
    return parts.filter(Boolean).join(" · ");
  }

  function badge(course: LearningPathCourseCatalogItem, compact: boolean) {
    const cls = "inline-flex shrink-0 items-center rounded-full px-2 py-[3px] text-[11px] font-semibold";
    if (course.coming_soon) return <span className={`${cls} ${SOON_BADGE}`}>Coming soon</span>;
    if (isFree(course))
      return <span className={`${cls} ${SUCCESS_BADGE}`}>{compact ? "Free · available" : "Free · available now"}</span>;
    return <span className={`${cls} ${NEUTRAL_CHIP}`}>{formatMoney(course.price, course.currency)}</span>;
  }

  function action(course: LearningPathCourseCatalogItem, compact: boolean) {
    const size = compact ? "min-h-9 px-3 text-[13px]" : "min-h-10 px-[18px] text-sm";
    if (course.coming_soon) {
      return <NotifyMeButton slug={course.slug} courseTitle={course.title} loggedIn={loggedIn} compact={compact} />;
    }
    const progress = progressByCourse.get(course.id);
    const href = `/courses/${course.slug}`;
    if (progress?.status === "complete")
      return (
        <Link href={href} className={`${BTN_GHOST} ${size}`} aria-label={`Review ${course.title}`}>
          Review
        </Link>
      );
    if (progress?.status === "in_progress")
      return (
        <Link href={href} className={`${BTN_PRIMARY} ${size}`} aria-label={`Continue ${course.title}`}>
          Continue
        </Link>
      );
    const label = isFree(course) ? (compact ? "Start" : "Start free") : "View course";
    return (
      <Link href={href} className={`${BTN_PRIMARY} ${size}`} aria-label={`${label}: ${course.title}`}>
        {label}
      </Link>
    );
  }

  function progressBar(course: LearningPathCourseCatalogItem) {
    const progress = progressByCourse.get(course.id);
    if (!progress || progress.status !== "in_progress") return null;
    return (
      <div className="mt-1 flex items-center gap-2">
        <div className="h-1.5 w-32 max-w-full overflow-hidden rounded-full bg-background">
          <div className="h-full rounded-full bg-accent" style={{ width: `${progress.percent}%` }} />
        </div>
        <span className="text-xs font-medium text-muted">{progress.percent}% done</span>
      </div>
    );
  }

  function numberCircle(course: LearningPathCourseCatalogItem, number: number) {
    const done = progressByCourse.get(course.id)?.status === "complete";
    return (
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${
          done
            ? "bg-success text-success-foreground"
            : course.coming_soon
              ? `border border-border ${NEUTRAL_CHIP}`
              : "bg-accent text-accent-foreground"
        }`}
      >
        {done ? <CheckIcon className="h-4 w-4" /> : number}
        {done && <span className="sr-only">Course {number}, completed</span>}
      </span>
    );
  }

  // --- Milestones & leaderboard (existing features) ---
  const milestonesPanel =
    pathMilestones.length === 0 ? (
      <p className="text-sm text-muted">No milestones are set up for this {noun} yet.</p>
    ) : (
      <div className="flex flex-col gap-4">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {pathMilestones.map((milestone) => (
            <li
              key={milestone.id}
              className={`flex flex-col gap-3 rounded-xl border border-border bg-background p-5 ${milestone.earned ? "" : "opacity-60"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="truncate text-base font-semibold text-foreground">{milestone.title}</h3>
                  {milestone.description && <p className="text-xs text-muted">{milestone.description}</p>}
                  <p className="text-xs font-medium text-accent">
                    {milestone.earned
                      ? `Earned ${milestone.earned_at ? new Date(milestone.earned_at).toLocaleDateString() : ""}`
                      : `Earn ${milestone.points} points`}
                  </p>
                </div>
                {milestone.icon_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={milestone.icon_url}
                    alt=""
                    className={`h-10 w-10 shrink-0 object-contain ${milestone.earned ? "" : "grayscale"}`}
                  />
                ) : (
                  <TrophyIcon className={`h-8 w-8 shrink-0 ${milestone.earned ? "text-accent" : "text-muted"}`} />
                )}
              </div>
              {!milestone.earned && (
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${overallPercent}%` }} />
                  </div>
                  <span className="text-xs font-medium text-muted">
                    {completedCourses}/{available.length} courses
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
        <Link href="/student/milestones" className="w-fit text-sm text-accent underline hover:text-accent-hover">
          View all milestones
        </Link>
      </div>
    );

  const leaderboardPanel =
    !leaderboard || leaderboard.entries.length === 0 ? (
      <p className="text-sm text-muted">No points earned yet. Complete a course or quiz to get on the board.</p>
    ) : (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">Ranked by points earned site-wide from milestones and achievements.</p>
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
          {leaderboard.entries.slice(0, 10).map((entry) => {
            const isMe = session !== null && entry.user_id === session.userId;
            return (
              <li
                key={entry.user_id}
                className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${isMe ? "bg-accent/10" : "bg-background"}`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex w-8 shrink-0 items-center justify-center text-center font-semibold text-muted">
                    {entry.rank <= 3 ? (
                      <TrophyIcon
                        className={`h-5 w-5 ${
                          entry.rank === 1 ? "text-yellow-500" : entry.rank === 2 ? "text-slate-400" : "text-amber-700"
                        }`}
                      />
                    ) : (
                      `#${entry.rank}`
                    )}
                  </span>
                  <span className={`font-medium ${isMe ? "text-accent" : "text-foreground"}`}>
                    {entry.name}
                    {isMe && " (you)"}
                  </span>
                </div>
                <span className="font-semibold text-accent">{entry.points} pts</span>
              </li>
            );
          })}
        </ul>
        {!leaderboard.entries.some((e) => session !== null && e.user_id === session.userId) && leaderboard.me && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
            <span className="font-medium text-accent">Your rank: #{leaderboard.me.rank}</span>
            <span className="font-semibold text-accent">{leaderboard.me.points} pts</span>
          </div>
        )}
        <Link href="/student/leaderboard" className="w-fit text-sm text-accent underline hover:text-accent-hover">
          View full leaderboard
        </Link>
      </div>
    );

  const progressCard = (
    <div className={`${CARD} flex flex-col gap-4 p-[22px]`}>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">Your progress</span>
        <strong className="text-[28px] leading-tight text-foreground">{overallPercent}% complete</strong>
        <span className="text-[13px] text-muted">
          {completedCourses} of {plural(available.length, "available course")} done
          {comingSoonCount > 0 && ` · ${comingSoonCount} coming soon`}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <ProgressRing percent={overallPercent} />
        <div className="flex flex-1 flex-col gap-1.5 text-sm">
          {[
            ["bg-success", "Completed", completedCourses],
            ["bg-accent", "In progress", inProgressCourses],
            ["bg-border", "Not started", notStartedCourses],
          ].map(([dot, label, count]) => (
            <div key={label as string} className="flex items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
              <span className="text-muted">{label}</span>
              <span className="ml-auto font-semibold text-foreground">{count}</span>
            </div>
          ))}
        </div>
      </div>
      {primaryCta && (
        <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-12 text-[15px]`}>
          {primaryCta.label}
        </Link>
      )}
    </div>
  );

  const includesList = (
    <>
      <div className="h-px bg-border" />
      <strong className="text-sm text-foreground">This {noun} includes</strong>
      <ul className="flex flex-col gap-4">
        {includes.map((item) => (
          <li key={item} className="flex items-center gap-2.5 text-sm text-foreground">
            <CheckIcon className="h-4 w-4 shrink-0 text-accent" />
            {item}
          </li>
        ))}
      </ul>
    </>
  );

  const buyCard = (id: string, className: string, full: boolean) =>
    offer && (
      <PathBuyCard
        path={path}
        offer={offer}
        canBuy={canStartTrack}
        loggedIn={loggedIn}
        premiumOn={features.premium_enabled}
        id={id}
        className={className}
      >
        {full && includesList}
      </PathBuyCard>
    );

  const priceCard = (
    <div className={`${CARD} flex flex-col gap-4 p-[22px]`}>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">Price</span>
        <strong className="text-[28px] leading-tight text-foreground">{priceHeadline}</strong>
        {priceSub && <span className="text-[13px] text-muted">{priceSub}</span>}
      </div>
      {primaryCta && (
        <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-12 text-[15px]`}>
          {primaryCta.label}
        </Link>
      )}
      {!loggedIn && (
        <Link href={loginHref(`/learning-paths/${path.slug}`)} className={`${BTN_GHOST} min-h-11 text-sm`}>
          Already a learner? Log in
        </Link>
      )}
      {includesList}
    </div>
  );

  return (
    <main className="flex-1 bg-background pb-[84px] sm:pb-0">
      {/* Hero band */}
      <section className={`border-b border-border ${HERO_BAND}`}>
        <div className="mx-auto flex w-full max-w-[1232px] flex-col gap-6 px-4 pb-[22px] pt-5 sm:px-6 sm:pb-10 sm:pt-7">
          <nav aria-label="Breadcrumb" className="hidden flex-wrap items-center gap-1.5 text-[13px] text-muted sm:flex">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
            <Link href="/learning-paths" className="hover:text-foreground">
              Learning Paths
            </Link>
            <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate text-foreground" aria-current="page">
              {path.title}
            </span>
          </nav>

          <div className={`grid grid-cols-1 items-center gap-10 ${hasCerts ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
            <div className="flex min-w-0 flex-col gap-3.5 sm:gap-[18px]">
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <span className="inline-flex items-center rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-accent">
                  {isCareerTrack ? "Career track" : "Learning path"}
                </span>
                {chips.map((chip, i) => (
                  <span
                    key={chip}
                    className={`items-center rounded-full px-2.5 py-1 text-xs font-semibold ${NEUTRAL_CHIP} ${i === 0 ? "inline-flex" : "hidden sm:inline-flex"}`}
                  >
                    {chip}
                  </span>
                ))}
                {levels && (
                  <span className={`hidden items-center rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${NEUTRAL_CHIP}`}>
                    {levels}
                  </span>
                )}
              </div>
              <h1 className="text-[32px] font-bold leading-[1.1] text-foreground sm:text-5xl sm:leading-[1.05] sm:tracking-[-0.02em]">
                {path.title}
              </h1>
              {path.description && (
                <div
                  className="max-w-[640px] text-[15px] leading-[1.55] text-muted sm:text-lg [&_a]:text-accent [&_p]:m-0 [&_p+p]:mt-2"
                  dangerouslySetInnerHTML={{ __html: path.description }}
                />
              )}

              {/* Desktop stats line */}
              <div className="hidden flex-wrap gap-[22px] text-sm text-foreground sm:flex">
                {path.courses.length > 0 && (
                  <span className="flex items-center gap-2">
                    <BookIcon />
                    <strong>{plural(path.courses.length, "course")}</strong>
                    {comingSoonCount > 0 && <span className="text-muted">· {available.length} available now</span>}
                  </span>
                )}
                {hasCerts && (
                  <span className="flex items-center gap-2">
                    <MedalIcon />
                    <strong>{plural(path.certs.length, "certification")}</strong>
                    {certProviders.length > 0 && <span className="text-muted">· {certProviders.join(", ")}</span>}
                  </span>
                )}
                {availableDuration && (
                  <span className="flex items-center gap-2">
                    <ClockIcon />
                    <strong>{availableDuration}</strong>
                    <span className="text-muted">
                      {comingSoonCount > 0 ? "available today · more coming" : "in total"}
                    </span>
                  </span>
                )}
                {learners > 0 && (
                  <span className="flex items-center gap-2">
                    <UsersIcon className="h-4 w-4 text-accent" />
                    <strong>{learners.toLocaleString("en-IN")}</strong>
                    <span className="text-muted">{learnersLabel}</span>
                  </span>
                )}
              </div>

              {learners > 0 && (
                <p className="flex items-center gap-2 text-sm text-muted sm:hidden">
                  <UsersIcon className="h-4 w-4 text-accent" />
                  <span>
                    <strong className="text-foreground">{learners.toLocaleString("en-IN")}</strong>{" "}
                    {learnersLabel}
                  </span>
                </p>
              )}

              {/* Phone stat tiles */}
              <div className={`grid gap-2 sm:hidden ${hasCerts ? "grid-cols-3" : "grid-cols-2"}`}>
                <div className={`${CARD} flex flex-col gap-0.5 p-2.5`}>
                  <strong className="text-lg leading-tight">{path.courses.length}</strong>
                  <span className="text-[11px] text-muted">{path.courses.length === 1 ? "course" : "courses"}</span>
                </div>
                {hasCerts && (
                  <div className={`${CARD} flex flex-col gap-0.5 p-2.5`}>
                    <strong className="text-lg leading-tight">{path.certs.length}</strong>
                    <span className="text-[11px] text-muted">{path.certs.length === 1 ? "certification" : "certifications"}</span>
                  </div>
                )}
                <div className={`${CARD} flex flex-col gap-0.5 p-2.5`}>
                  <strong className="truncate text-lg leading-tight">
                    {priceHeadline === "Free to start" ? "Free" : priceHeadline}
                  </strong>
                  <span className="text-[11px] text-muted">
                    {priceHeadline === "Free to start"
                      ? "to start"
                      : priceHeadline !== "Free" && firstAvailable && path.courses.length > 1
                        ? offer
                          ? offer.state === "owned" && offer.owned_count < offer.open_count + offer.coming_soon_count
                            ? "open courses"
                            : "whole path"
                          : `course ${firstNumber}`
                        : "price"}
                  </span>
                </div>
              </div>
              {hasCerts && (
                <div className="flex items-center gap-2 sm:hidden">
                  <span className="text-xs text-muted">Prepares you for</span>
                  {phoneLogos.map((cert) => (
                    <CertLogo key={cert.id} cert={cert} className="h-7 w-9 rounded-lg text-[10px]" />
                  ))}
                </div>
              )}

              {/* Phones: the main actions sit in the bottom bar; Start track goes here. */}
              {buyCard("buy-phone", "sm:hidden", false)}
              <div className="mt-1 sm:hidden">{startTrack}</div>
              {(primaryCta || previewHref) && (
                <div className="mt-1 hidden flex-wrap items-center gap-2.5 sm:flex">
                  {barBuys && (
                    <a href="#buy" className={`${BTN_PRIMARY} min-h-12 px-[22px] text-[15px]`}>
                      Buy the whole path · {priceHeadline}
                    </a>
                  )}
                  {startTrack}
                  {primaryCta && !barBuys && (
                    <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-12 px-[22px] text-[15px]`}>
                      {primaryCta.label}
                    </Link>
                  )}
                  {previewHref && (
                    <Link href={previewHref} className={`${BTN_GHOST} min-h-12 px-[18px] text-sm`}>
                      <PlayIcon />
                      Watch first lesson
                    </Link>
                  )}
                </div>
              )}
            </div>

            {hasCerts && (
              <div className={`${CARD} hidden min-w-0 flex-col gap-3.5 p-[22px] sm:flex`}>
                <span className={EYEBROW}>Prepares you for</span>
                <ul className="flex flex-col gap-3.5">
                  {path.certs.map((cert) => {
                    const sub = certSubline(cert);
                    return (
                      <li
                        key={cert.id}
                        className="flex items-center gap-3 rounded-xl border border-border bg-background px-3 py-2.5"
                      >
                        <CertLogo cert={cert} className="h-11 w-11 rounded-xl text-xs" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <strong className="text-sm text-foreground">{cert.name}</strong>
                          {sub && <span className="text-xs text-muted">{sub}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {navItems.length > 1 && <SectionNav items={navItems} mobileItems={mobileNavItems} />}

      <div className="mx-auto grid w-full max-w-[1232px] grid-cols-1 items-start gap-8 px-4 pb-16 pt-[18px] sm:px-6 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6 sm:gap-10">
          {hasOverview && (
            <section id="overview" aria-labelledby="overview-h" className={`${SECTION} order-2 gap-2.5 sm:order-1 sm:gap-4`}>
              {path.outcomes.length > 0 && (
                <>
                  <h2 id="overview-h" className="text-xl font-bold text-foreground sm:text-2xl">
                    What you&apos;ll be able to do
                  </h2>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] sm:gap-3">
                    {path.outcomes.map((outcome) => (
                      <li key={outcome} className="flex items-start gap-2.5 text-sm leading-normal text-foreground sm:text-[15px]">
                        <CheckIcon className={`mt-[3px] h-4 w-4 shrink-0 sm:mt-0.5 sm:h-[18px] sm:w-[18px] ${SUCCESS_TEXT}`} />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {(path.audience || path.prerequisites) && (
                <div className={`grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] ${path.outcomes.length > 0 ? "mt-2" : ""}`}>
                  {path.outcomes.length === 0 && (
                    <h2 id="overview-h" className="sr-only">
                      Overview
                    </h2>
                  )}
                  {path.audience && (
                    <div className={`${CARD} flex flex-col gap-1.5 p-[18px]`}>
                      <strong className="text-[15px] text-foreground">Who it&apos;s for</strong>
                      <span className="whitespace-pre-line text-sm leading-[1.55] text-muted">{path.audience}</span>
                    </div>
                  )}
                  {path.prerequisites && (
                    <div className={`${CARD} flex flex-col gap-1.5 p-[18px]`}>
                      <strong className="text-[15px] text-foreground">Before you start</strong>
                      <span className="whitespace-pre-line text-sm leading-[1.55] text-muted">{path.prerequisites}</span>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {hasRoadmap && (
            <section id="roadmap" aria-labelledby="roadmap-h" className={`${SECTION} order-1 gap-3 sm:order-2 sm:gap-4`}>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 id="roadmap-h" className="text-xl font-bold text-foreground sm:text-2xl">
                  Your roadmap
                </h2>
                {path.courses.length > 1 && (
                  <span className="hidden text-sm text-muted sm:inline">
                    {hasCerts ? "Take them in order, or jump to the certification you need" : "Take them in order"}
                  </span>
                )}
              </div>
              {stageGroups.map((group, gi) => (
                <div key={`${group.label}-${gi}`} className="flex flex-col gap-3 sm:gap-2.5">
                  {group.label && (
                    <div className="mt-1.5 flex items-center gap-2.5 sm:mt-0">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-amber-700 dark:text-accent sm:text-xs">
                        {group.label}
                      </span>
                      <span aria-hidden="true" className="hidden h-px flex-1 bg-border sm:block" />
                    </div>
                  )}
                  <ol className="flex flex-col gap-3 sm:gap-2.5">
                    {group.courses.map(({ course, number }) => {
                      const meta = courseMeta(course);
                      return (
                        <li key={course.id}>
                          {/* Desktop / tablet row */}
                          <article className={`${CARD} hidden flex-wrap items-center gap-4 px-4 py-3.5 sm:flex`}>
                            {numberCircle(course, number)}
                            <CourseCover course={course} size="row" />
                            <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-bold leading-[1.3] text-foreground">
                                  <Link href={`/courses/${course.slug}`} className="hover:text-accent">
                                    {course.title}
                                  </Link>
                                </h3>
                                {badge(course, false)}
                              </div>
                              {meta && <span className="text-[13px] text-muted">{meta}</span>}
                              {progressBar(course)}
                            </div>
                            {action(course, false)}
                          </article>
                          {/* Phone row */}
                          <article className={`${CARD} flex items-start gap-3 p-3 sm:hidden`}>
                            <CourseCover course={course} size="compact" />
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                              <h3 className="text-sm font-bold leading-[1.35] text-foreground">
                                <Link href={`/courses/${course.slug}`}>
                                  <span className="sr-only">Course {number}: </span>
                                  {course.title}
                                </Link>
                              </h3>
                              {progressBar(course)}
                              <div className="flex items-center justify-between gap-2">
                                {badge(course, true)}
                                {action(course, true)}
                              </div>
                            </div>
                          </article>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </section>
          )}

          {hasCerts && (
            <section id="certs" aria-labelledby="certs-h" className={`${SECTION} order-3 gap-3 sm:gap-4`}>
              <h2 id="certs-h" className="text-xl font-bold text-foreground sm:text-2xl">
                Certifications this {noun} prepares you for
              </h2>
              <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
                {path.certs.map((cert) => {
                  const prep = prepCourseFor(cert, path.courses);
                  const sub = certSubline(cert, "Exam ");
                  return (
                    <li key={cert.id} className={`${CARD} flex flex-col gap-2.5 p-[18px]`}>
                      <CertLogo cert={cert} className="h-11 w-11 rounded-xl text-xs" />
                      <strong className="text-[15px] leading-[1.35] text-foreground">{cert.name}</strong>
                      {sub && <span className="text-[13px] text-muted">{sub}</span>}
                      {prep && (
                        <span className="text-[13px] text-foreground">
                          Prep course:{" "}
                          <Link href={`/courses/${prep.slug}`} className="text-muted hover:text-accent">
                            {prep.title}
                          </Link>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <PathJobsSection
            data={pathJobs}
            heading={`Jobs this ${noun} prepares you for`}
            noun={noun}
            premiumNote={jobsUpsell}
            className="order-4"
          />

          <section
            id="progress"
            aria-labelledby="progress-h"
            className={`${SECTION} ${CARD} order-4 gap-5 p-[22px] ${canSeeGamification ? "" : "sm:flex-row sm:flex-wrap sm:items-center"}`}
          >
            {canSeeGamification ? (
              <>
                <h2 id="progress-h" className="text-xl font-bold text-foreground">
                  Milestones &amp; leaderboard
                </h2>
                <PathTabs
                  tabs={[
                    { id: "milestones", label: "Milestones", content: milestonesPanel },
                    { id: "leaderboard", label: "Leaderboard", content: leaderboardPanel },
                  ]}
                />
              </>
            ) : (
              <>
                <div className="flex flex-col gap-1.5 sm:flex-[1_1_320px]">
                  <h2 id="progress-h" className="text-xl font-bold text-foreground">
                    Earn milestones as you go
                  </h2>
                  <p className="text-sm leading-[1.55] text-muted">
                    Finishing courses and quizzes earns you points on the leaderboard
                    {path.milestones.length > 0
                      ? `, and completing the ${noun} unlocks ${path.milestones.length === 1 ? "this milestone badge" : "these milestone badges"}.`
                      : "."}{" "}
                    {loggedIn ? null : (
                      <Link href={loginHref(`/learning-paths/${path.slug}#progress`)} className="text-accent hover:text-accent-hover">
                        Log in to track yours
                      </Link>
                    )}
                  </p>
                </div>
                {path.milestones.length > 0 && (
                  <ul className="flex flex-wrap gap-2.5">
                    {path.milestones.slice(0, 4).map((m) => (
                      <li key={m.id} className="flex w-[76px] flex-col items-center gap-1.5">
                        <span className={`flex h-[52px] w-[52px] items-center justify-center rounded-[14px] border border-border ${NEUTRAL_CHIP}`}>
                          {m.icon_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.icon_url} alt="" className="h-7 w-7 object-contain" />
                          ) : (
                            <TrophyIcon className="h-6 w-6 text-muted" />
                          )}
                        </span>
                        <span className="text-center text-[11px] text-muted">{m.title}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>

          {hasFaq && (
            <section id="faq" aria-labelledby="faq-h" className={`${SECTION} order-5 gap-2.5`}>
              <h2 id="faq-h" className="mb-1.5 text-xl font-bold text-foreground sm:text-2xl">
                <span className="sm:hidden">FAQ</span>
                <span className="hidden sm:inline">Frequently asked questions</span>
              </h2>
              <FaqAccordion faqs={path.faqs} />
            </section>
          )}
        </div>

        <aside className="hidden min-w-0 flex-col gap-4 sm:flex lg:sticky lg:top-32">
          {buyCard("buy", "", !hasProgressCard)}
          {hasProgressCard ? progressCard : !offer && priceCard}
          <div className={`${CARD} flex flex-col gap-2.5 p-[18px]`}>
            <strong className="text-sm text-foreground">Share this {noun}</strong>
            <div className="flex items-center gap-2 rounded-[10px] border border-dashed border-border py-1.5 pl-3 pr-1.5">
              <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-muted" title={shareUrl}>
                {shareLabel}
              </span>
              <CopyLinkButton url={shareUrl} />
            </div>
          </div>
        </aside>
      </div>

      {/* Phones: price/progress and the main action pinned to the bottom (mockup). */}
      {primaryCta && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:hidden">
          <div className="flex min-w-0 flex-1 flex-col">
            <strong className="truncate text-[15px] text-foreground">
              {hasProgressCard && !barBuys ? `${overallPercent}% complete` : priceHeadline}
            </strong>
            <span className="truncate text-xs text-muted">
              {hasProgressCard && !barBuys ? `${completedCourses} of ${plural(available.length, "course")} done` : barSub}
            </span>
          </div>
          {barBuys ? (
            <a href="#buy-phone" className={`${BTN_PRIMARY} min-h-[46px] px-4 text-sm`}>
              Buy the path
            </a>
          ) : (
            <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-[46px] px-4 text-sm`}>
              {primaryCta.short}
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
