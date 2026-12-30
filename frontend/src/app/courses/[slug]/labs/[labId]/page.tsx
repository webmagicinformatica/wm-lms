import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { LabPublic } from "@/lib/types";
import { curriculumItemHref, flattenCurriculum, playerNext } from "@/lib/curriculum";
import { formatDuration } from "@/lib/format";
import { LessonRail, LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { InstructorCard } from "@/components/brand/instructor-card";
import { getHomepageSettings } from "@/lib/homepage-settings";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { VideoEmbed } from "@/components/lesson-viewer/video-embed";
import { ItemNav, StudyBar } from "@/components/lesson-viewer/study-bar";
import { LessonLayout, TheatreToggle } from "@/components/lesson-viewer/lesson-layout";
import { LessonTab, LessonTabs } from "@/components/lesson-viewer/lesson-tabs";
import { ResourceList } from "@/components/lesson-viewer/resource-list";
import { AskInstructorContent, showAskInstructor } from "@/components/lesson-viewer/ask-instructor";
import { LockIcon } from "@/components/ui/icons";
import { getSiteFeatures } from "@/lib/site-features";
import { canAccessWholeCourse } from "@/lib/course-access";
import { loginHref } from "@/lib/next-path";
import { curriculumItemMetadata, getCatalogCourse, notFoundUnlessUuid } from "@/lib/curriculum-metadata";
import { SimLabPlayer } from "@/components/sim/sim-lab-player";
import { isPracticeLab, LabKindIcon, labKindLabel } from "@/components/lab-kind";
import { labCost, labPlatform, minutesFromText, parseLabGuide, htmlText } from "@/lib/lab-guide";
import { LabChecklistProvider } from "@/components/lab/lab-checklist";
import { LabStepBar, LabStepRail, type NavExtra } from "@/components/lab/lab-step-nav";
import { GuideCodeBlocks, LabFinish, PrintLabButton } from "@/components/lab/lab-finish";
import { CostWarning, GuidePart, LabSummaryCard } from "@/components/lab/lab-guide-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; labId: string }>;
}): Promise<Metadata> {
  const { slug, labId } = await params;
  return curriculumItemMetadata(slug, "lab", labId);
}

export default async function LabPage({
  params,
}: {
  params: Promise<{ slug: string; labId: string }>;
}) {
  const { slug, labId } = await params;
  notFoundUnlessUuid(labId);

  const course = await getCatalogCourse(slug);

  let lab: LabPublic | null = null;
  let requiresEnrollment = false;
  try {
    lab = await apiFetch<LabPublic>(`/api/labs/${labId}/content?course_id=${course.id}`);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    if (err.status === 401) {
      redirect(loginHref(`/courses/${slug}/labs/${labId}`));
    }
    if (err.status === 403) {
      requiresEnrollment = true;
    } else {
      throw err;
    }
  }

  // The catalog payload includes title/duration for every lab regardless of
  // enrollment, so the title row and sidebar can render even when the
  // content fetch above was denied.
  const labMeta = course.labs.find((l) => l.id === labId);

  const curriculum = flattenCurriculum(course.sections, course.labs);
  const currentCurriculumIndex = curriculum.findIndex((item) => item.kind === "lab" && item.id === labId);
  const prevItem = currentCurriculumIndex > 0 ? curriculum[currentCurriculumIndex - 1] : null;
  const nextItem =
    currentCurriculumIndex >= 0 && currentCurriculumIndex < curriculum.length - 1
      ? curriculum[currentCurriculumIndex + 1]
      : null;

  const labDuration = labMeta?.duration_seconds ? formatDuration(labMeta.duration_seconds) : null;

  const [session, wholeCourseUnlocked, siteFeatures] = await Promise.all([
    getOptionalSession(),
    canAccessWholeCourse(course),
    getSiteFeatures(),
  ]);
  const role = session?.role ?? null;

  const unlocked = !requiresEnrollment && lab !== null;
  const hasVideo = unlocked && Boolean(lab?.video_url);
  const resources = lab?.resources ?? [];

  const tabs: LessonTab[] = [];
  if (unlocked && lab) {
    tabs.push({
      id: "overview",
      label: "Overview",
      content: lab.description ? (
        <TextLesson html={lab.description} />
      ) : (
        <p className="text-[15px] text-muted">No instructions available for this lab.</p>
      ),
    });
    if (resources.length > 0) {
      tabs.push({
        id: "resources",
        label: "Resources",
        count: resources.length,
        content: <ResourceList resources={resources} />,
      });
    }
  }

  const simulator = unlocked ? (lab?.simulator ?? null) : null;
  const practice = isPracticeLab(labMeta ?? lab ?? {});

  // LU-01..09: the guide read into parts for the summary card, the step checklist and the clean-up.
  const guide = parseLabGuide(unlocked ? lab?.description : null);
  const checklistOn = guide.structured && !simulator;
  const platform = labPlatform(
    guide.whereText || htmlText([guide.goal?.html, guide.before?.html, guide.introHtml].filter(Boolean).join(" ")),
    { courseSlug: slug, practice },
  );
  const cost = labCost(guide.whereText);
  const minutes = labMeta?.duration_seconds ? Math.max(1, Math.round(labMeta.duration_seconds / 60)) : minutesFromText(guide.whereText);
  const beforeText = guide.before ? htmlText(guide.before.html) : "";
  const beforeInCard = Boolean(guide.before) && beforeText.length <= 600 && !guide.before!.html.includes("<pre");
  const showCostWarning = Boolean(platform?.cloud) && guide.cleanupItems.length > 0 && !guide.nothingToCleanUp;
  // The lesson the lab practises: the nearest lesson before it in the course.
  const watchFirstItem =
    currentCurriculumIndex > 0
      ? curriculum.slice(0, currentCurriculumIndex).reverse().find((item) => item.kind === "lesson") ?? null
      : null;
  const watchFirst = watchFirstItem ? { title: watchFirstItem.title, href: curriculumItemHref(slug, watchFirstItem) } : null;
  const navSteps = guide.steps.map((st) => ({ key: st.key, anchor: st.anchor, number: st.number ?? 0, label: st.label }));
  const navExtras: NavExtra[] = [
    ...(guide.check ? [{ anchor: guide.check.anchor, label: "Check your work" }] : []),
    ...(guide.cleanup ? [{ anchor: "lab-cleanup", label: "Clean up" }] : []),
    { anchor: "lab-finish", label: "Mark the lab done" },
  ];
  const useNewGuide = unlocked && Boolean(lab?.description) && (guide.steps.length > 0 || guide.cleanup || guide.check || guide.goal);
  const meta = [labKindLabel(labMeta ?? lab ?? {}), lab?.video_url ? "video walkthrough" : null, labDuration]
    .filter(Boolean)
    .join(" · ");

  const title = labMeta?.title ?? lab?.title ?? "Lab";
  const nextHref = nextItem ? curriculumItemHref(slug, nextItem) : null;
  const labHref = `/courses/${slug}/labs/${labId}`;

  const header = (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-3">
      <div className="mr-2 flex min-w-[min(100%,16rem)] flex-1 flex-col gap-1.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold uppercase tracking-wide text-muted">
          <LabKindIcon lab={labMeta ?? lab ?? {}} className="h-3.5 w-3.5" />
          {labKindLabel(labMeta ?? lab ?? {})}
          {curriculum[currentCurriculumIndex]?.sectionTitle && (
            <span className="hidden min-w-0 truncate font-medium normal-case tracking-normal sm:inline">
              · {curriculum[currentCurriculumIndex].sectionTitle}
            </span>
          )}
        </p>
        <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-[28px]">{title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
          {useNewGuide ? null : meta}
          {lab?.completed && (
            <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">Done</span>
          )}
          {labMeta?.is_preview && (
            <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">Free preview</span>
          )}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {useNewGuide && <PrintLabButton />}
        {hasVideo && <TheatreToggle />}
      </div>
    </div>
  );

  const finish =
    unlocked && lab ? (
      <LabFinish
        labId={labId}
        courseId={course.id}
        nextHref={nextHref}
        nextLabel={nextItem?.title ?? null}
        reviewHref={`/courses/${slug}#rate-course`}
        cleanupItems={guide.nothingToCleanUp ? [] : guide.cleanupItems}
        cloud={platform?.cloud ?? null}
        signedIn={Boolean(session)}
        loginHref={loginHref(labHref)}
      />
    ) : null;

  const body =
    !unlocked || !lab ? (
      <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-border bg-surface px-4 py-16 text-center">
        <LockIcon className="h-8 w-8 text-muted" />
        <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
        <p className="max-w-sm text-sm text-muted">This lab is only available to students enrolled in {course.title}.</p>
        <Link
          href={`/courses/${slug}#enroll`}
          className="mt-1 inline-flex min-h-11 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          Enroll to unlock
        </Link>
      </div>
    ) : useNewGuide ? (
      <>
        <LabSummaryCard
          guide={guide}
          minutes={minutes}
          platform={platform}
          cost={cost}
          hasVideo={hasVideo}
          watchFirst={watchFirst}
          beforeInCard={beforeInCard}
          showProgress={checklistOn}
        />
        {showCostWarning && platform?.cloud && <CostWarning cloud={platform.cloud} items={guide.cleanupItems[0]?.key === "c-all" ? 0 : guide.cleanupItems.length} />}
        {simulator && (
          <SimLabPlayer
            simulator={simulator}
            courseHref={nextHref ?? `/courses/${slug}`}
            courseLabel={nextItem ? "Continue to the next item" : "Back to the course"}
          />
        )}
        <div className="flex items-start gap-8">
          <GuideCodeBlocks className="min-w-0 flex-1">
            <div className="lab-print-root flex min-w-0 flex-1 flex-col gap-6">
              {guide.introHtml && <TextLesson html={guide.introHtml} />}
              {guide.before && !beforeInCard && (
                <section id="lab-before" aria-labelledby="lab-before-h" className="scroll-mt-32 flex flex-col gap-3 rounded-[16px] border border-border bg-surface p-4 sm:p-5">
                  <h2 id="lab-before-h" className="text-[18px] font-bold tracking-tight text-foreground">
                    {guide.before.title || "Before you start"}
                  </h2>
                  <TextLesson html={guide.before.html} />
                </section>
              )}
              {guide.sections.map((section) => (
                <GuidePart key={section.anchor} section={section} guide={guide} checklist={checklistOn} />
              ))}
              {resources.length > 0 && (
                <section aria-labelledby="lab-files-h" className="flex flex-col gap-3 border-t border-border pt-6">
                  <h2 id="lab-files-h" className="text-[18px] font-bold tracking-tight text-foreground">
                    Files and links
                  </h2>
                  <ResourceList resources={resources} />
                </section>
              )}
              {finish}
            </div>
          </GuideCodeBlocks>
          {checklistOn && <LabStepRail steps={navSteps} extras={navExtras} />}
        </div>
        {checklistOn && <LabStepBar steps={navSteps} extras={navExtras} />}
      </>
    ) : (
      <>
        <p
          className={`flex items-start gap-2.5 rounded-[12px] border px-3.5 py-2.5 text-sm ${
            practice ? "border-accent/40 bg-accent/10" : "border-border bg-surface"
          }`}
        >
          <LabKindIcon lab={labMeta ?? lab} className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <span className="text-foreground/85">
            {practice ? (
              <>
                <strong className="text-foreground">Practice lab:</strong> runs right here in your browser.
                Nothing to install, nothing to sign up for. Type the commands yourself; each step is checked for you.
              </>
            ) : (
              <>
                <strong className="text-foreground">Guided lab:</strong> you&apos;ll work with the real tools,
                usually with your own free account. Follow the steps below at your own pace.
              </>
            )}
          </span>
        </p>
        {simulator && (
          <SimLabPlayer
            simulator={simulator}
            courseHref={nextHref ?? `/courses/${slug}`}
            courseLabel={nextItem ? "Continue to the next item" : "Back to the course"}
          />
        )}
        {(!simulator || lab.description || resources.length > 0) && <LessonTabs tabs={tabs} label="Lab details" />}
        {finish}
      </>
    );

  return (
    <>
      <StudyBar
        slug={slug}
        course={course}
        current={{ kind: "lab", id: labId }}
        role={role}
        askInstructor={
          showAskInstructor(siteFeatures.live_training_enabled, role) ? <AskInstructorContent course={course} /> : null
        }
      />
      <main className={`flex flex-1 flex-col bg-background ${useNewGuide && checklistOn ? "pb-28 xl:pb-0 print:pb-0" : ""}`}>
        <LessonLayout
          wide={!!simulator}
          sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentLabId={labId} unlocked={wholeCourseUnlocked} footer={<InstructorCard settings={await getHomepageSettings()} variant="compact" />} />}
          rail={<LessonRail slug={slug} sections={course.sections} labs={course.labs} currentLabId={labId} unlocked={wholeCourseUnlocked} />}
        >
          <LabChecklistProvider
            labId={labId}
            courseId={course.id}
            signedIn={Boolean(session)}
            initial={lab?.checklist ?? null}
            initialCompleted={Boolean(lab?.completed)}
            stepKeys={checklistOn ? guide.steps.map((st) => st.key) : []}
            cleanupKeys={guide.nothingToCleanUp ? [] : guide.cleanupItems.map((i) => i.key)}
          >
            {hasVideo && lab?.video_url && (
              <div className="print:hidden">
                <VideoEmbed
                  url={lab.video_url}
                  captionsUrl={lab.captions_url}
                  chaptersUrl={lab.chapters_url}
                  languages={(lab.video_tracks ?? []).flatMap((t) =>
                    t.video_url
                      ? [{ lang: t.lang, label: t.label, src: t.video_url, captionsUrl: t.captions_url, chaptersUrl: t.chapters_url }]
                      : [],
                  )}
                  lessonId={`lab-${labId}`}
                  title={title}
                  courseTitle={course.title}
                  next={playerNext(slug, nextItem, wholeCourseUnlocked)}
                />
              </div>
            )}
            {header}
            {body}
            <ItemNav slug={slug} prev={prevItem} next={nextItem} />
          </LabChecklistProvider>
        </LessonLayout>
      </main>
    </>
  );
}
