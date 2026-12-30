import { UsersIcon } from "@/components/ui/icons";
import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { publicFetch, visitorFetchOrNotFound } from "@/lib/public-fetch";
import { getOptionalSession } from "@/lib/dal";
import type { TrackApiKind } from "@/lib/student-tracks";
import { StartTrackButton } from "@/components/student/start-track-button";
import {
  CertificationCatalogDetail,
  CertificationCourseCatalogItem,
  CertificationPathLink,
  SubscriptionPlanDefinition,
} from "@/lib/types";
import { pageMetadata, stripHtml } from "@/lib/seo";
import { formatDuration } from "@/lib/format";
import { formatMoney } from "@/lib/format-money";
import { loginHref } from "@/lib/next-path";
import type { MockPack } from "@/lib/mock-tests";
import { effectivePrice, getSiteFeatures, requireCoursesVisible } from "@/lib/site-features";
import { ProgressRing } from "@/components/ui/progress-ring";
import { ChevronRightIcon } from "@/components/ui/icons";
import { SectionNav, SectionNavItem } from "@/components/learning-path/section-nav";
import { PathJobsSection, getPathJobs, hasPathJobs } from "@/components/career/path-jobs";
import { getPremiumStatus, shouldUpsell } from "@/lib/premium-status";
import { FaqAccordion } from "@/components/learning-path/faq-accordion";
import { NotifyMeButton } from "@/components/learning-path/notify-me-button";
import { ReadinessCheck } from "@/components/certification/readiness-check";
import {
  BTN_GHOST,
  BTN_PRIMARY,
  BookIcon,
  CARD,
  CheckIcon,
  CourseCover,
  EYEBROW,
  SECTION,
  Svg,
} from "@/components/learning-path/page-ui";
import {
  HERO_BAND,
  NEUTRAL_CHIP,
  PROVIDER_FULL_NAMES,
  PROVIDER_NAMES,
  PROVIDER_TEXT,
  Provider,
  SOON_BADGE,
  SUCCESS_BADGE,
  SUCCESS_TEXT,
  certProvider,
  joinList,
  plural,
  textProvider,
} from "@/components/learning-path/path-helpers";
import { courseDone, courseTotals, itemPercent, itemSummary, totalItems } from "@/lib/course-items";
import type { LearningPathCourseCatalogItem } from "@/lib/types";

// Mockups: Certification.dc.html (desktop) and CertificationMobile.dc.html.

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

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** "12 Nov 2026" from an ISO date, without timezone drift. */
function formatCheckedOn(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const PathIcon = () => (
  <Svg className="h-[22px] w-[22px] text-amber-700 dark:text-accent">
    <path d="M3 17c4-8 8 4 12-4s4-6 6-6" />
    <circle cx="3" cy="17" r="1.5" />
    <circle cx="21" cy="7" r="1.5" />
  </Svg>
);
const MedalCircle = ({ className }: { className: string }) => (
  <span className={`flex shrink-0 items-center justify-center rounded-full bg-green-600/10 dark:bg-[#86efac]/15 ${className}`}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true" className={`h-4 w-4 ${SUCCESS_TEXT}`}>
      <circle cx="12" cy="9" r="6" />
      <path d="m9 14-2 8 5-3 5 3-2-8" />
    </svg>
  </span>
);

/** Exam fact label -> the phone hero tile that already shows it. */
const PHONE_TILE_FACTS: Record<string, string> = { Level: "level", Duration: "exam", "Exam fee": "exam fee" };

const PROVIDER_ORDER: Provider[] = ["AWS", "AZ", "GCP"];

function pathSubline(path: CertificationPathLink): string | null {
  if (path.certs.length === 0) return null;
  const providers = [
    ...new Set(
      path.certs
        .map(certProvider)
        .filter((p): p is Exclude<Provider, "OTHER"> => p !== "OTHER")
        .sort((a, b) => PROVIDER_ORDER.indexOf(a) - PROVIDER_ORDER.indexOf(b))
        .map((p) => PROVIDER_NAMES[p]),
    ),
  ];
  const noun = path.certs.length === 1 ? "certification" : "certifications";
  return `Prepares you for ${path.certs.length} ${providers.length > 0 ? `${joinList(providers)} ` : ""}${noun}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const certification = await visitorFetchOrNotFound<CertificationCatalogDetail>(
    `/api/catalog/certifications/${slug}`,
  );
  return pageMetadata({
    title: certification.title,
    description: certification.description,
    path: `/certifications/${slug}`,
    // Generated preview with the title on it (opengraph-image.tsx).
    image: `/certifications/${slug}/opengraph-image`,
  });
}

/** SEO-26: people search "<exam> cost in India". A US-dollar fee gets a rough
 * rupee figure ("USD 150 (about ₹14,000)"); the provider charges the real
 * amount. Rate checked 24 Dec 2026 (₹92.89); refresh it with the monthly report. */
const USD_TO_INR = 93;
function withRupees(fee: string | null | undefined): string | null | undefined {
  // A US price where India's differs (Microsoft) would mislead "cost in India" readers.
  if (!fee || /₹|INR|rupee|varies by country|United States/i.test(fee)) return fee;
  const m = fee.match(/(?:USD|US\$|\$)\s?(\d+(?:,\d{3})*(?:\.\d+)?)(?:\s?USD)?|(\d+(?:,\d{3})*(?:\.\d+)?)\s?USD/i);
  if (!m) return fee;
  const usd = Number((m[1] ?? m[2]).replace(/,/g, ""));
  if (!Number.isFinite(usd) || usd <= 0) return fee;
  const inr = Math.round((usd * USD_TO_INR) / 100) * 100;
  const at = (m.index ?? 0) + m[0].length;
  return `${fee.slice(0, at)} (about ₹${inr.toLocaleString("en-IN")})${fee.slice(at)}`;
}

export default async function CertificationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireCoursesVisible(); // P6-22
  const features = await getSiteFeatures();
  const { slug } = await params;
  const [cert, session, mockPack, certJobs] = await Promise.all([
    visitorFetchOrNotFound<CertificationCatalogDetail>(`/api/catalog/certifications/${slug}`),
    getOptionalSession(),
    apiFetch<MockPack>(`/api/mock-tests/${slug}`).catch(() => null),
    getPathJobs("certifications", slug),
  ]);
  // PATH-09: one Premium line under the matching jobs, for visitors and learners without Premium.
  const jobsUpsell =
    (certJobs?.job_count ?? 0) > 0 &&
    (!session || session.role === "STUDENT") &&
    shouldUpsell(await getPremiumStatus()) &&
    // The mock-test card already says "Included in Premium": one upsell per page.
    !mockPack?.premium_enabled;
  // Mock exams for this certification, when a pack is published (Premium, or
  // sold per pack while Premium is off).
  const mockCard = mockPack && (
    <Link
      href={`/mock-tests/${slug}`}
      className={`${CARD} flex flex-col gap-1.5 p-[18px] hover:border-accent/60`}
    >
      <span className="text-xs font-semibold uppercase tracking-wide text-accent">Mock tests</span>
      <strong className="text-sm text-foreground">
        {mockPack.exams.length} full-length {mockPack.exam_code} practice exams
      </strong>
      <span className="text-[13px] leading-normal text-muted">
        Timed like the real exam, with explanations and results by domain.{" "}
        {mockPack.owned
          ? "You have these."
          : mockPack.premium_enabled
            ? "Included in Premium. Start with a free 15-question readiness check."
            : formatMoney(mockPack.price, mockPack.currency)}
      </span>
      <span className="text-sm font-semibold text-accent">
        {mockPack.owned ? "Open mock tests →" : mockPack.premium_enabled ? "Check your readiness free →" : "See the mock tests →"}
      </span>
    </Link>
  );
  const loggedIn = session !== null;
  // "Start this track": a track is the learner's only after they start it.
  const trackKind: TrackApiKind = "certification";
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
      signInHref={session ? undefined : `/login?next=${encodeURIComponent(`/certifications/${slug}`)}`}
    />
  );

  const isFree = (c: CertificationCourseCatalogItem) => effectivePrice(c.price, features) === 0;

  // --- Exam facts (exam code / level live on the linked certification tool) ---
  const examTool = cert.certs[0] ?? null;
  const provider: Provider =
    [...cert.certs.map(certProvider), textProvider(cert.title)].find((p) => p !== "OTHER") ?? "OTHER";
  const providerName = provider === "OTHER" ? null : PROVIDER_FULL_NAMES[provider];
  const level = examTool?.level?.trim() || null;
  const facts = (
    [
      ["Exam code", examTool?.exam_code?.trim()],
      ["Level", level],
      ["Duration", cert.exam_duration],
      ["Questions", cert.exam_questions],
      ["Exam fee", withRupees(cert.exam_fee)],
      ["Delivery", cert.exam_delivery],
    ] as [string, string | null | undefined][]
  ).filter((f): f is [string, string] => !!f[1]);
  const phoneTiles = (
    [
      [level, "level"],
      [cert.exam_duration, "exam"],
      [withRupees(cert.exam_fee) ?? null, "exam fee"],
    ] as [string | null, string][]
  ).filter((t): t is [string, string] => !!t[0]);

  // --- Courses / progress ---
  const courses = cert.courses;
  const available = courses.filter((c) => !c.coming_soon);
  const comingSoonCount = courses.length - available.length;
  const questionCount = available.reduce((sum, c) => sum + c.question_count, 0);
  const quizCount = available.reduce((sum, c) => sum + c.quiz_count, 0);
  const labCount = available.reduce((sum, c) => sum + c.lab_count, 0);
  const certificateCourses = courses.filter((c) => c.certificate_enabled).length;
  const progressByCourse = new Map(available.map((c) => [c.id, courseProgress(c)]));
  const allItems = available.reduce((sum, c) => sum + totalItems(courseTotals(c)), 0);
  const doneItems = available.reduce((sum, c) => sum + totalItems(courseDone(c) ?? { lessons: 0, labs: 0, quizzes: 0 }), 0);
  const hasProgressCard = loggedIn && available.length > 0;
  const overallPercent = hasProgressCard && allItems > 0 ? Math.round((doneItems / allItems) * 100) : 0;
  const progressValues = [...progressByCourse.values()];
  const completedCourses = progressValues.filter((p) => p?.status === "complete").length;
  const inProgressCourses = progressValues.filter((p) => p?.status === "in_progress").length;
  const notStartedCourses = available.length - completedCourses - inProgressCourses;

  // --- Primary call to action ---
  const hasStarted = doneItems > 0;
  const nextCourse =
    available.find((c) => progressByCourse.get(c.id)?.status === "in_progress") ??
    available.find((c) => progressByCourse.get(c.id)?.status !== "complete") ??
    available[0];
  const firstFree = available.find(isFree);
  let primaryCta: { href: string; label: string; short: string } | null = null;
  if (hasStarted && nextCourse) {
    primaryCta = { href: `/courses/${nextCourse.slug}`, label: `Continue with ${nextCourse.title}`, short: "Continue" };
  } else if (firstFree) {
    primaryCta = { href: `/courses/${firstFree.slug}`, label: `Start free with ${firstFree.title}`, short: "Start free" };
  } else if (available[0]) {
    primaryCta = { href: `/courses/${available[0].slug}`, label: `Start with ${available[0].title}`, short: "Start" };
  }

  // --- Price card ---
  const paidAvailable = available.filter((c) => !isFree(c));
  let plan: SubscriptionPlanDefinition | null = null;
  if (features.subscriptions_enabled && courses.some((c) => !isFree(c) && c.included_in_subscription)) {
    const plans = await publicFetch<SubscriptionPlanDefinition[]>("/api/subscription-plans").catch(
      () => [] as SubscriptionPlanDefinition[],
    );
    plan = plans.filter((p) => Number(p.price) > 0).sort((a, b) => Number(a.price) - Number(b.price))[0] ?? null;
  }
  const firstAvailable = available[0];
  const firstNumber = firstAvailable ? courses.indexOf(firstAvailable) + 1 : 0;
  let priceHeadline: string;
  const priceParts: string[] = [];
  let barSub: string;
  if (!firstAvailable) {
    priceHeadline = "Coming soon";
    priceParts.push(`${plural(courses.length, "prep course")} on the way`);
    barSub = priceParts[0];
  } else if (isFree(firstAvailable)) {
    const allFree = comingSoonCount === 0 && paidAvailable.length === 0;
    priceHeadline = allFree ? "Free" : "Free to start";
    if (allFree) {
      priceParts.push(courses.length === 1 ? `${firstAvailable.title} is free` : `All ${courses.length} prep courses are free`);
    } else {
      priceParts.push(`${firstAvailable.title} is free`);
      if (paidAvailable.length > 0) {
        priceParts.push(
          plan && paidAvailable.some((c) => c.included_in_subscription)
            ? `the rest with ${plan.name}`
            : "the rest sold separately",
        );
      }
      if (comingSoonCount > 0) priceParts.push(`${comingSoonCount} more coming soon`);
    }
    barSub = allFree ? priceParts[0] : `Step ${firstNumber} is free`;
  } else {
    priceHeadline = formatMoney(firstAvailable.price, firstAvailable.currency);
    priceParts.push(`Step ${firstNumber}`);
    if (plan && firstAvailable.included_in_subscription) priceParts.push(`or every course with ${plan.name}`);
    else if (available.length > 1) priceParts.push("other steps priced separately");
    barSub = priceParts.join(" · ");
  }
  if (cert.no_coding && firstAvailable) barSub = `${barSub} · no coding`;

  const includes: string[] = [];
  if (courses.length > 0) includes.push(`${plural(courses.length, "prep course")}${cert.no_coding ? ", no coding" : ""}`);
  if (questionCount > 0) includes.push(`Practice quizzes · ${plural(questionCount, "question")}`);
  else if (quizCount > 0) includes.push(plural(quizCount, "practice quiz", "practice quizzes"));
  if (labCount > 0) includes.push(plural(labCount, "hands-on lab"));
  if (certificateCourses > 0) {
    includes.push(certificateCourses === courses.length ? "Certificate for each course" : "Course completion certificates");
  }
  if (cert.learning_paths[0]) includes.push(`Part of the ${cert.learning_paths[0].title} path`);

  const learners = cert.learner_count ?? 0;

  // --- Hero ---
  const levelChip = [level, cert.no_coding ? "no coding" : null].filter(Boolean).join(" · ");
  const coursesStat =
    courses.length === 0
      ? null
      : comingSoonCount === 0
        ? null
        : available.length === 0
          ? "coming soon"
          : `${available.length} available now, ${comingSoonCount} coming soon`;

  // --- Sections present (empty ones are hidden) ---
  const hasExam = facts.length > 0;
  const hasPlan = courses.length > 0;
  const hasDomains = cert.exam_domains.length > 0;
  const hasReady = cert.readiness_items.length > 0;
  const hasFaq = cert.faqs.length > 0;
  const navAll: (SectionNavItem & { show: boolean })[] = [
    { id: "exam", label: "The exam", show: hasExam },
    { id: "plan", label: "Prep plan", show: hasPlan },
    { id: "domains", label: "What's covered", show: hasDomains },
    { id: "ready", label: "Am I ready?", show: hasReady },
    { id: "jobs", label: "Jobs", show: hasPathJobs(certJobs) },
    { id: "faq", label: "FAQ", show: hasFaq },
  ];
  const navItems = navAll.filter((i) => i.show).map(({ id, label }) => ({ id, label }));
  // Phones put the prep plan first and the exam-covered breakdown before the
  // full fact tiles (mockup CertificationMobile.dc.html; level/duration/fee
  // are already in the hero tiles there). Chips follow the phone order.
  const PHONE_ORDER = ["plan", "domains", "exam", "ready", "faq"];
  const mobileNavItems = [...navItems].sort((a, b) => PHONE_ORDER.indexOf(a.id) - PHONE_ORDER.indexOf(b.id));

  const readyThreshold = Math.min(
    cert.readiness_items.length,
    Math.max(1, cert.readiness_threshold ?? Math.ceil(cert.readiness_items.length * 0.8)),
  );
  const lastCourse = courses[courses.length - 1];
  const readyNote =
    courses.length > 1 && lastCourse
      ? `Looks like you could go straight to ${lastCourse.title}.`
      : "Looks like you're close to ready for the exam.";
  const notReadyNote = courses[0]
    ? `Start with ${courses[0].title} — it covers these from scratch.`
    : "Work through the prep plan to cover these.";

  const bookSentence = (() => {
    const who = providerName ? `with ${providerName} ` : "";
    if (cert.practice_target_percent) {
      return `Book ${who}when your practice scores are consistently above ${cert.practice_target_percent}%.`;
    }
    return `Book the exam ${who}when you're ready.`;
  })();

  // --- Step pieces ---
  function stepLabel(course: CertificationCourseCatalogItem, number: number): string {
    const stage = course.stage?.trim();
    return stage ? `Step ${number} · ${stage}` : `Step ${number}`;
  }

  function courseMeta(course: CertificationCourseCatalogItem): string {
    const parts: (string | null | undefined)[] = [course.instructor_display_name];
    if (course.coming_soon) parts.push("coming soon");
    else parts.push(formatDuration(course.total_duration_seconds), itemSummary(courseTotals(course)) || null);
    return parts.filter(Boolean).join(" · ");
  }

  function badge(course: CertificationCourseCatalogItem, compact: boolean) {
    const cls = "inline-flex shrink-0 items-center rounded-full px-2 py-[3px] text-[11px] font-semibold";
    const progress = progressByCourse.get(course.id);
    if (course.coming_soon) return <span className={`${cls} ${SOON_BADGE}`}>Coming soon</span>;
    if (progress?.status === "complete") return <span className={`${cls} ${SUCCESS_BADGE}`}>Completed</span>;
    if (isFree(course)) return <span className={`${cls} ${SUCCESS_BADGE}`}>{compact ? "Free" : "Free · available now"}</span>;
    return <span className={`${cls} ${NEUTRAL_CHIP}`}>{formatMoney(course.price, course.currency)}</span>;
  }

  function action(course: CertificationCourseCatalogItem, compact: boolean) {
    const size = compact ? "min-h-11 w-full px-4 text-sm" : "min-h-11 px-[18px] text-sm";
    if (course.coming_soon) {
      return compact ? (
        <NotifyMeButton
          slug={course.slug}
          courseTitle={course.title}
          loggedIn={loggedIn}
          fullWidth
          label="Notify me when it launches"
          doneLabel="We'll email you when it's live"
        />
      ) : (
        <NotifyMeButton slug={course.slug} courseTitle={course.title} loggedIn={loggedIn} />
      );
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
    const label = isFree(course) ? "Start free" : "View course";
    return (
      <Link href={href} className={`${BTN_PRIMARY} ${size}`} aria-label={`${label}: ${course.title}`}>
        {label}
      </Link>
    );
  }

  function progressBar(course: CertificationCourseCatalogItem) {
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

  function numberCircle(course: CertificationCourseCatalogItem, number: number, size: string) {
    const done = progressByCourse.get(course.id)?.status === "complete";
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${size} ${
          done
            ? "bg-success text-success-foreground"
            : course.coming_soon
              ? `border border-border ${NEUTRAL_CHIP}`
              : "bg-accent text-accent-foreground"
        }`}
      >
        {done ? <CheckIcon className="h-4 w-4" /> : number}
        <span className="sr-only">{done ? `Step ${number}, completed` : ""}</span>
      </span>
    );
  }

  const bookTitle = cert.official_url ? (
    <a href={cert.official_url} target="_blank" rel="noopener noreferrer" className="text-foreground hover:text-accent">
      Book and pass the exam <span aria-hidden="true">↗</span>
      <span className="sr-only">(opens the official exam page)</span>
    </a>
  ) : (
    "Book and pass the exam"
  );

  const progressCard = (
    <div className={`${CARD} flex flex-col gap-4 p-[22px]`}>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">Your prep progress</span>
        <strong className="text-[28px] leading-tight text-foreground">{overallPercent}% complete</strong>
        <span className="text-[13px] text-muted">
          {completedCourses} of {plural(available.length, "available course")} done
          {comingSoonCount > 0 && ` · ${comingSoonCount} coming soon`}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <ProgressRing percent={overallPercent} />
        <div className="flex flex-1 flex-col gap-1.5 text-sm">
          {(
            [
              ["bg-success", "Completed", completedCourses],
              ["bg-accent", "In progress", inProgressCourses],
              ["bg-border", "Not started", notStartedCourses],
            ] as const
          ).map(([dot, label, count]) => (
            <div key={label} className="flex items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
              <span className="text-muted">{label}</span>
              <span className="ml-auto font-semibold text-foreground">{count}</span>
            </div>
          ))}
        </div>
      </div>
      {primaryCta && (
        <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-12 text-[15px]`}>
          {hasStarted ? "Continue" : primaryCta.short}
        </Link>
      )}
    </div>
  );

  const priceCard = (
    <div className={`${CARD} flex flex-col gap-4 p-[22px]`}>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">Prep price</span>
        <strong className="text-[28px] leading-tight text-foreground">{priceHeadline}</strong>
        {priceParts.length > 0 && <span className="text-[13px] text-muted">{priceParts.join(" · ")}</span>}
      </div>
      {primaryCta && (
        <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-12 text-[15px]`}>
          {primaryCta.short}
        </Link>
      )}
      {!loggedIn && (
        <Link href={loginHref(`/certifications/${cert.slug}`)} className={`${BTN_GHOST} min-h-11 text-sm`}>
          Already a learner? Log in
        </Link>
      )}
      {includes.length > 0 && (
        <>
          <div className="h-px bg-border" />
          <strong className="text-sm text-foreground">Your prep includes</strong>
          <ul className="flex flex-col gap-4">
            {includes.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm text-foreground">
                <CheckIcon className="h-4 w-4 shrink-0 text-amber-700 dark:text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );

  return (
    <main className="flex-1 bg-background pb-[84px] sm:pb-0">
      {/* Hero band */}
      <section className={`border-b border-border ${HERO_BAND}`}>
        <div className="mx-auto flex w-full max-w-[1232px] flex-col gap-6 px-4 pb-[22px] pt-4 sm:px-6 sm:pb-10 sm:pt-7">
          <nav aria-label="Breadcrumb" className="hidden flex-wrap items-center gap-1.5 text-[13px] text-muted sm:flex">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
            <Link href="/certifications" className="hover:text-foreground">
              Certifications
            </Link>
            <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate text-foreground" aria-current="page">
              {cert.title}
            </span>
          </nav>

          <div
            className={`grid grid-cols-1 items-center gap-3.5 sm:gap-10 ${cert.thumbnail_url ? "lg:grid-cols-[minmax(0,1fr)_400px]" : ""}`}
          >
            <div className="flex min-w-0 flex-col gap-3.5 sm:gap-[18px]">
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <span className="inline-flex items-center rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-accent">
                  Certification prep
                </span>
                {providerName && (
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${NEUTRAL_CHIP} ${PROVIDER_TEXT[provider]}`}>
                    {providerName}
                  </span>
                )}
                {levelChip && (
                  <span className={`hidden items-center rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${NEUTRAL_CHIP}`}>
                    {levelChip}
                  </span>
                )}
                {cert.category && (
                  <span className={`hidden items-center rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${NEUTRAL_CHIP}`}>
                    {cert.category.name}
                  </span>
                )}
              </div>
              <h1 className="text-[28px] font-bold leading-[1.15] text-foreground sm:text-[46px] sm:leading-[1.08] sm:tracking-[-0.02em]">
                {cert.title}
              </h1>
              {cert.description && (
                <div
                  className="max-w-[640px] text-[15px] leading-[1.55] text-muted sm:text-lg [&_a]:text-accent [&_p]:m-0 [&_p+p]:mt-2"
                  dangerouslySetInnerHTML={{ __html: cert.description }}
                />
              )}

              {/* Desktop stats line */}
              {(courses.length > 0 || questionCount > 0 || learners > 0) && (
                <div className="hidden flex-wrap gap-[22px] text-sm text-foreground sm:flex">
                  {courses.length > 0 && (
                    <span className="flex items-center gap-2">
                      <BookIcon />
                      <strong>{plural(courses.length, "prep course")}</strong>
                      {coursesStat && <span className="text-muted">· {coursesStat}</span>}
                    </span>
                  )}
                  {questionCount > 0 && (
                    <span className="flex items-center gap-2">
                      <Svg className="h-4 w-4 text-accent">
                        <path d="M5 12l4 4L19 6" />
                      </Svg>
                      <strong>Practice quizzes</strong>
                      <span className="text-muted">· {plural(questionCount, "question")}</span>
                    </span>
                  )}
                  {learners > 0 && (
                    <span className="flex items-center gap-2">
                      <UsersIcon className="h-4 w-4 text-accent" />
                      <strong>{learners.toLocaleString("en-IN")}</strong>
                      <span className="text-muted">{learners === 1 ? "student" : "students"} enrolled</span>
                    </span>
                  )}
                </div>
              )}

              {learners > 0 && (
                <p className="flex items-center gap-2 text-sm text-muted sm:hidden">
                  <UsersIcon className="h-4 w-4 text-accent" />
                  <span>
                    <strong className="text-foreground">{learners.toLocaleString("en-IN")}</strong>{" "}
                    {learners === 1 ? "student" : "students"} enrolled
                  </span>
                </p>
              )}

              {/* Phone stat tiles */}
              {phoneTiles.length > 0 && (
                <div className={`grid gap-2 sm:hidden ${["", "grid-cols-1", "grid-cols-2", "grid-cols-3"][phoneTiles.length]}`}>
                  {phoneTiles.map(([value, label]) => (
                    <div key={label} className={`${CARD} flex min-w-0 flex-col gap-0.5 p-2.5`}>
                      <strong className="text-[15px] font-semibold leading-tight text-foreground">
                        {value}
                      </strong>
                      <span className="text-[11px] text-muted">{label}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Phones: the main actions sit in the bottom bar; Start track goes here. */}
              <div className="mt-1 sm:hidden">{startTrack}</div>
              {(primaryCta || hasPlan) && (
                <div className="mt-1 hidden flex-wrap items-center gap-2.5 sm:flex">
                  {startTrack}
                  {primaryCta && (
                    <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-12 px-[22px] text-[15px]`}>
                      {primaryCta.label}
                    </Link>
                  )}
                  {hasPlan && (
                    <a href="#plan" className={`${BTN_GHOST} min-h-12 px-[18px] text-sm`}>
                      See the prep plan
                    </a>
                  )}
                </div>
              )}
            </div>

            {cert.thumbnail_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cert.thumbnail_url}
                alt={`${cert.title} certification`}
                className="order-first aspect-video w-full rounded-[14px] border border-border object-cover sm:max-w-[560px] sm:rounded-2xl lg:order-none lg:max-w-none"
              />
            )}
          </div>
        </div>
      </section>

      {navItems.length > 1 && <SectionNav items={navItems} mobileItems={mobileNavItems} />}

      <div className="mx-auto grid w-full max-w-[1232px] grid-cols-1 items-start gap-8 px-4 pb-6 pt-[18px] sm:px-6 sm:pb-16 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6 sm:gap-10">
          {hasExam && (
            <section id="exam" aria-labelledby="exam-h" className={`${SECTION} order-4 gap-3 sm:order-1 sm:gap-4`}>
              <h2 id="exam-h" className="text-xl font-bold text-foreground sm:text-2xl">
                The exam at a glance
              </h2>
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] sm:gap-3">
                {facts.map(([label, value]) => (
                  <div
                    key={label}
                    className={`${CARD} min-w-0 flex-col gap-1.5 p-3.5 sm:flex sm:p-4 ${
                      // Phones already show these in the hero stat tiles.
                      PHONE_TILE_FACTS[label] && phoneTiles.some((t) => t[1] === PHONE_TILE_FACTS[label]) ? "hidden" : "flex"
                    }`}
                  >
                    <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">{label}</dt>
                    <dd className="break-words text-[15px] font-bold text-foreground sm:text-[17px]">{value}</dd>
                  </div>
                ))}
              </dl>
              {(providerName || cert.official_url || cert.facts_checked_on) && (
                <p className="text-[13px] text-muted">
                  {[
                    providerName ? <span key="from">Exam details from {providerName}</span> : null,
                    cert.official_url ? (
                      <a
                        key="guide"
                        href={cert.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-700 hover:text-accent-hover dark:text-accent"
                      >
                        official exam guide ↗
                      </a>
                    ) : null,
                    cert.facts_checked_on ? (
                      <span key="checked">last checked {formatCheckedOn(cert.facts_checked_on)}</span>
                    ) : null,
                  ]
                    .filter(Boolean)
                    .flatMap((node, i) => (i === 0 ? [node] : [<span key={`sep-${i}`}> · </span>, node]))}
                </p>
              )}
            </section>
          )}

          {hasPlan && (
            <section id="plan" aria-labelledby="plan-h" className={`${SECTION} order-1 gap-3 sm:order-2 sm:gap-4`}>
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 id="plan-h" className="text-xl font-bold text-foreground sm:text-2xl">
                  Your prep plan
                </h2>
                <span className="hidden text-sm text-muted sm:inline">
                  {courses.length <= 10 ? NUMBER_WORDS[courses.length] : courses.length}{" "}
                  {courses.length === 1 ? "step" : "steps"}
                  {firstFree && !hasStarted ? " · start free today" : ""}
                </span>
              </div>

              {/* Desktop / tablet stepper */}
              <ol className="hidden flex-col sm:flex">
                {courses.map((course, index) => {
                  const desc = stripHtml(course.description);
                  const meta = courseMeta(course);
                  return (
                    <li key={course.id} className="flex gap-4">
                      <div className="flex w-8 shrink-0 flex-col items-center">
                        {numberCircle(course, index + 1, "h-8 w-8")}
                        <span aria-hidden="true" className="my-1.5 w-0.5 flex-1 bg-border" />
                      </div>
                      <article className={`${CARD} mb-3.5 flex min-w-0 flex-1 flex-wrap items-center gap-4 p-4`}>
                        <CourseCover course={course} size="step" />
                        <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`${EYEBROW} text-[11px]`}>{stepLabel(course, index + 1)}</span>
                            {badge(course, false)}
                          </div>
                          <h3 className="text-[17px] font-bold leading-[1.3] text-foreground">
                            <Link href={`/courses/${course.slug}`} className="hover:text-accent">
                              {course.title}
                            </Link>
                          </h3>
                          {desc && <p className="line-clamp-2 text-sm leading-normal text-muted">{desc}</p>}
                          {meta && <span className="text-[13px] text-muted">{meta}</span>}
                          {progressBar(course)}
                        </div>
                        {action(course, false)}
                      </article>
                    </li>
                  );
                })}
                <li className="flex gap-4">
                  <div className="flex w-8 shrink-0 justify-center">
                    <MedalCircle className="h-8 w-8" />
                  </div>
                  <div className="flex flex-1 flex-col gap-0.5 pt-1">
                    <strong className="text-[15px] text-foreground">{bookTitle}</strong>
                    <span className="text-sm text-muted">{bookSentence}</span>
                  </div>
                </li>
              </ol>

              {/* Phone cards */}
              <ol className="flex flex-col gap-3 sm:hidden">
                {courses.map((course, index) => {
                  const desc = stripHtml(course.description);
                  const meta = course.coming_soon
                    ? null
                    : [formatDuration(course.total_duration_seconds), itemSummary(courseTotals(course)) || null]
                        .filter(Boolean)
                        .join(" · ");
                  return (
                    <li key={course.id}>
                      <article className={`${CARD} flex flex-col gap-2.5 p-3.5`}>
                        <div className="flex items-center gap-3">
                          {numberCircle(course, index + 1, "h-7 w-7")}
                          <span className={`${EYEBROW} text-[11px]`}>{course.stage?.trim() || `Step ${index + 1}`}</span>
                          <span className="ml-auto">{badge(course, true)}</span>
                        </div>
                        <h3 className="text-base font-bold leading-[1.3] text-foreground">
                          <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                        </h3>
                        {(desc || meta) && (
                          <p className="text-[13px] leading-normal text-muted">
                            {desc && <span className="line-clamp-2">{desc}</span>}
                            {meta && <span className="block">{meta}</span>}
                          </p>
                        )}
                        {progressBar(course)}
                        {action(course, true)}
                      </article>
                    </li>
                  );
                })}
                <li className="flex items-center gap-2.5 px-0.5 py-1 text-sm">
                  <Svg className={`h-5 w-5 shrink-0 ${SUCCESS_TEXT}`}>
                    <circle cx="12" cy="9" r="6" />
                    <path d="m9 14-2 8 5-3 5 3-2-8" />
                  </Svg>
                  <span>
                    <strong className="text-foreground">Then:</strong>{" "}
                    {cert.official_url ? (
                      <a href={cert.official_url} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-foreground">
                        book the exam{providerName ? ` with ${providerName}` : ""}
                      </a>
                    ) : (
                      <span className="text-muted">book the exam{providerName ? ` with ${providerName}` : ""}</span>
                    )}
                  </span>
                </li>
              </ol>
            </section>
          )}

          {hasDomains && (
            <section id="domains" aria-labelledby="domains-h" className={`${SECTION} order-2 gap-2.5 sm:order-3 sm:gap-4`}>
              <h2 id="domains-h" className="text-xl font-bold text-foreground sm:text-2xl">
                What the exam covers
              </h2>
              <ul className={`${CARD} divide-y divide-border overflow-hidden`}>
                {cert.exam_domains.map((domain, i) => (
                  <li
                    key={i}
                    className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:px-[18px] sm:py-4"
                  >
                    <div className="flex min-w-0 flex-col gap-1 sm:flex-[1_1_260px]">
                      <div className="flex justify-between gap-2">
                        <strong className="text-sm font-semibold text-foreground sm:text-[15px] sm:font-bold">{domain.name}</strong>
                        {domain.weight_percent != null && (
                          <span className="text-[13px] font-semibold text-foreground sm:hidden">{domain.weight_percent}%</span>
                        )}
                      </div>
                      {domain.course_title && (
                        <span className="hidden text-[13px] text-muted sm:block">
                          Covered in:{" "}
                          {domain.course_slug ? (
                            <Link href={`/courses/${domain.course_slug}`} className="hover:text-accent">
                              {domain.course_title}
                            </Link>
                          ) : (
                            domain.course_title
                          )}
                        </span>
                      )}
                    </div>
                    {domain.weight_percent != null && (
                      <div className="flex items-center gap-2.5 sm:w-[180px]">
                        <div
                          className="h-[5px] flex-1 overflow-hidden rounded-full bg-border sm:h-1.5"
                          role="img"
                          aria-label={`${domain.weight_percent}% of the exam`}
                        >
                          <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, domain.weight_percent)}%` }} />
                        </div>
                        <span className="hidden w-11 text-right text-[13px] font-semibold text-foreground sm:inline">
                          {domain.weight_percent}%
                        </span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <p className="hidden text-[13px] text-muted sm:block">
                Section names and weights from the{" "}
                {cert.official_url ? (
                  <a href={cert.official_url} target="_blank" rel="noopener noreferrer" className="text-amber-700 hover:text-accent-hover dark:text-accent">
                    official exam guide
                  </a>
                ) : (
                  "official exam guide"
                )}
                .
              </p>
            </section>
          )}

          {hasReady && (
            <section id="ready" aria-labelledby="ready-h" className={`${SECTION} ${CARD} order-5 gap-3.5 p-[18px] sm:order-4 sm:p-[22px]`}>
              <ReadinessCheck
                items={cert.readiness_items}
                threshold={readyThreshold}
                readyNote={readyNote}
                notReadyNote={notReadyNote}
              />
            </section>
          )}

          {cert.learning_paths.map((path) => {
            const sub = pathSubline(path);
            return (
              <section
                key={path.id}
                aria-label={`Part of the learning path ${path.title}`}
                className={`${CARD} order-3 flex items-center gap-3 p-3.5 sm:order-5 sm:flex-wrap sm:gap-4 sm:p-[18px]`}
              >
                <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/15 sm:flex">
                  <PathIcon />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-[1_1_280px]">
                  <span className="text-xs text-muted sm:text-[13px]">
                    Part of the {path.kind === "CAREER_TRACK" ? "career track" : "learning path"}
                  </span>
                  <strong className="text-[15px] text-foreground sm:text-base">{path.title}</strong>
                  {sub && <span className="hidden text-[13px] text-muted sm:block">{sub}</span>}
                </div>
                <Link
                  href={`/learning-paths/${path.slug}`}
                  className={`${BTN_GHOST} min-h-10 px-4 text-sm sm:min-h-11 sm:px-[18px]`}
                  aria-label={`View the ${path.title} path`}
                >
                  <span className="sm:hidden">View →</span>
                  <span className="hidden sm:inline">View path →</span>
                </Link>
              </section>
            );
          })}

          {mockCard && <div className="order-5 sm:hidden">{mockCard}</div>}

          <PathJobsSection
            data={certJobs}
            heading="Jobs this certification helps you get"
            noun="certification"
            premiumNote={jobsUpsell}
            className="order-5"
          />

          {hasFaq && (
            <section id="faq" aria-labelledby="faq-h" className={`${SECTION} order-6 gap-2.5`}>
              <h2 id="faq-h" className="mb-1.5 text-xl font-bold text-foreground sm:text-2xl">
                <span className="sm:hidden">FAQ</span>
                <span className="hidden sm:inline">Frequently asked questions</span>
              </h2>
              <FaqAccordion faqs={cert.faqs} />
            </section>
          )}
        </div>

        <aside className="hidden min-w-0 flex-col gap-4 sm:flex lg:sticky lg:top-32">
          {hasProgressCard ? progressCard : priceCard}
          {mockCard}
          {features.live_training_enabled && (
            <div className={`${CARD} flex flex-col gap-2.5 p-[18px]`}>
              <strong className="text-sm text-foreground">Not sure where to start?</strong>
              <span className="text-[13px] leading-normal text-muted">
                Talk to an advisor about this exam and the right plan for your team.
              </span>
              <Link href="/talk-to-advisor" className={`${BTN_GHOST} min-h-10 text-sm`}>
                Talk to an advisor
              </Link>
            </div>
          )}
        </aside>
      </div>

      {/* Phones: price/progress and the main action pinned to the bottom (mockup). */}
      {primaryCta && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:hidden">
          <div className="flex min-w-0 flex-1 flex-col">
            <strong className="truncate text-[15px] text-foreground">
              {hasProgressCard && hasStarted ? `${overallPercent}% complete` : priceHeadline}
            </strong>
            <span className="truncate text-xs text-muted">
              {hasProgressCard && hasStarted ? `${completedCourses} of ${plural(available.length, "course")} done` : barSub}
            </span>
          </div>
          <Link href={primaryCta.href} className={`${BTN_PRIMARY} min-h-[46px] px-4 text-sm`}>
            {primaryCta.short}
          </Link>
        </div>
      )}
    </main>
  );
}
