import type { Metadata } from "next";

import { apiFetchOrNotFound, apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { ClassroomCatalogDetail, Event, GoogleReviewList } from "@/lib/types";
import { getEnrollmentSummaries } from "@/lib/student";
import { pageMetadata } from "@/lib/seo";
import { ClassroomHero } from "@/components/classroom-detail/classroom-hero";
import { SectionNav } from "@/components/classroom-detail/section-nav";
import { StickyCtaSidebar } from "@/components/classroom-detail/sticky-cta-sidebar";
import { WhyJoinCards } from "@/components/classroom-detail/why-join-cards";
import { MarketStatsSection } from "@/components/classroom-detail/market-stats-section";
import { CourseOverviewSection } from "@/components/classroom-detail/course-overview-section";
import { CertificationCallout } from "@/components/classroom-detail/certification-callout";
import { CourseBreakdownList } from "@/components/classroom-detail/course-breakdown-list";
import { SkillsToolsGrid } from "@/components/classroom-detail/skills-tools-grid";
import { CareerSupportCards } from "@/components/classroom-detail/career-support-cards";
import { BatchDemographics } from "@/components/classroom-detail/batch-demographics";
import { TestimonialsCarousel } from "@/components/classroom-detail/testimonials-carousel";
import { HiringCompaniesLogos } from "@/components/classroom-detail/hiring-companies-logos";
import { FinancingSection } from "@/components/classroom-detail/financing-section";
import { FaqAccordion } from "@/components/classroom-detail/faq-accordion";
import { requireLiveTraining } from "@/lib/site-features";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  // Redirect before the API call, which 404s while live training is off:
  // otherwise some crawlers can get the 404 instead of the redirect (SEO-17).
  const { slug } = await params;
  await requireLiveTraining(slug);
  const classroom = await apiFetchOrNotFound<ClassroomCatalogDetail>(`/api/catalog/classrooms/${slug}`);
  return pageMetadata({
    title: classroom.title,
    description: classroom.description,
    path: `/classrooms/${slug}`,
    image: classroom.thumbnail_url,
  });
}

export default async function ClassroomDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await requireLiveTraining(slug);
  const classroom = await apiFetchOrNotFound<ClassroomCatalogDetail>(`/api/catalog/classrooms/${slug}`);
  const session = await getOptionalSession();

  const classroomEvents = await apiFetch<Event[]>(`/api/events?classroom_id=${classroom.id}`);
  const demoEvent =
    classroomEvents.find((e) => e.type === "DEMO_LECTURE") ?? classroomEvents[0] ?? null;

  // Site-wide Google Reviews carousel (shared across all classroom pages),
  // replacing what used to be per-classroom admin-curated testimonials.
  const reviewData = await apiFetch<GoogleReviewList>("/api/reviews?min_rating=4&limit=5");
  const reviews = reviewData.items.filter((r) => !!r.text);

  let isFullyEnrolled = false;
  if (session && (session.role === "STUDENT" || session.role === "ADMIN") && classroom.courses.length > 0) {
    const enrollments = await getEnrollmentSummaries();
    const enrolledCourseIds = new Set(
      enrollments.filter((e) => e.status === "ACTIVE").map((e) => e.course_id),
    );
    isFullyEnrolled = classroom.courses.every((c) => enrolledCourseIds.has(c.id));
  }

  const isFree = Number(classroom.price) === 0;

  // Mirrors each section's own "hide when empty" logic, so the sticky jump
  // nav never links to a spot with nothing in it.
  const hasOverview =
    classroom.highlights.length > 0 ||
    classroom.market_stats.length > 0 ||
    !!classroom.description ||
    classroom.who_this_is_for.length > 0 ||
    classroom.prerequisites.length > 0 ||
    classroom.certificate_enabled ||
    classroom.certs.length > 0;
  const hasSkillsTools = classroom.tools.length > 0 || classroom.skills_covered.length > 0;
  const hasCareerSupport = classroom.career_support_features.length > 0 || classroom.batch_profile.length > 0;
  const hasReviews = reviews.length > 0 || classroom.hiring_partners.length > 0;
  const hasPricing =
    !isFree &&
    (!!(classroom.installment_amount && classroom.installment_months) ||
      !!classroom.financing_note ||
      classroom.financing_partners.length > 0);
  const hasFaqs = classroom.faqs.length > 0;

  const availableIds = new Set(
    [
      hasOverview && "overview",
      "learning-path",
      hasSkillsTools && "skills-tools",
      hasCareerSupport && "career-support",
      hasReviews && "reviews",
      hasPricing && "pricing",
      hasFaqs && "faqs",
    ].filter((id): id is string => typeof id === "string"),
  );

  return (
    <main className="flex-1 bg-background">
      <ClassroomHero classroom={classroom} demoEvent={demoEvent} />
      <SectionNav availableIds={availableIds} />

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 py-12 lg:grid-cols-[1fr_340px] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-12">
          {hasOverview && (
            <div id="overview" className="flex scroll-mt-32 flex-col gap-12">
              <WhyJoinCards highlights={classroom.highlights} />
              <MarketStatsSection stats={classroom.market_stats} />
              <CourseOverviewSection
                description={classroom.description}
                whoThisIsFor={classroom.who_this_is_for}
                prerequisites={classroom.prerequisites}
              />
              <CertificationCallout certificateEnabled={classroom.certificate_enabled} certs={classroom.certs} />
            </div>
          )}

          <div id="learning-path" className="scroll-mt-32">
            <CourseBreakdownList courses={classroom.courses} />
          </div>

          {hasSkillsTools && (
            <div id="skills-tools" className="scroll-mt-32">
              <SkillsToolsGrid tools={classroom.tools} skillsCovered={classroom.skills_covered} />
            </div>
          )}

          {hasCareerSupport && (
            <div id="career-support" className="flex scroll-mt-32 flex-col gap-12">
              <CareerSupportCards features={classroom.career_support_features} />
              <BatchDemographics rows={classroom.batch_profile} />
            </div>
          )}

          {hasReviews && (
            <div id="reviews" className="flex scroll-mt-32 flex-col gap-12">
              <TestimonialsCarousel testimonials={reviews} profileUrl={reviewData.profile_url} />
              <HiringCompaniesLogos companies={classroom.hiring_partners} />
            </div>
          )}

          {hasPricing && (
            <div id="pricing" className="scroll-mt-32">
              <FinancingSection
                price={classroom.price}
                currency={classroom.currency}
                financingNote={classroom.financing_note}
                installmentAmount={classroom.installment_amount}
                installmentMonths={classroom.installment_months}
                financingPartners={classroom.financing_partners}
              />
            </div>
          )}

          {hasFaqs && (
            <div id="faqs" className="scroll-mt-32">
              <FaqAccordion faqs={classroom.faqs} />
            </div>
          )}
        </div>

        <div className="min-w-0 lg:sticky lg:top-32 lg:h-fit">
          <StickyCtaSidebar
            classroom={classroom}
            isFree={isFree}
            isFullyEnrolled={isFullyEnrolled}
            isLoggedIn={!!session}
          />
        </div>
      </div>
    </main>
  );
}
