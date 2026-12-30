import Link from "next/link";

import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { CleanupChecklist, LabProgressBar, StepTick } from "@/components/lab/lab-checklist";
import { CheckDetails, Chevron } from "@/components/lab/lab-finish";
import {
  AlertTriangleIcon,
  BookOpenIcon,
  ClockIcon,
  CloudIcon,
  FileTextIcon,
  GithubIcon,
  GlobeIcon,
  LaptopIcon,
  PlayCircleIcon,
  TerminalIcon,
  VideoOffIcon,
} from "@/components/ui/icons";
import type { GuideSection, LabGuide, LabPlatform } from "@/lib/lab-guide";

/** LU-03..07: the server-rendered parts of the lab page. Client pieces (ticks, bars) come from lab-checklist. */

const PLATFORM_ICONS: Record<LabPlatform["icon"], typeof CloudIcon> = {
  cloud: CloudIcon,
  terminal: TerminalIcon,
  github: GithubIcon,
  browser: GlobeIcon,
  laptop: LaptopIcon,
  doc: FileTextIcon,
};

function Fact({ icon: Icon, label, value, detail }: { icon: typeof CloudIcon; label: string; value: string; detail?: string | null }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-accent/12 text-accent min-[400px]:flex" aria-hidden="true">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</dt>
        <dd className="text-[14px] font-semibold leading-snug text-foreground">{value}</dd>
        {detail && <dd className="text-[12px] leading-snug text-muted">{detail}</dd>}
      </div>
    </div>
  );
}

const COST_TEXT = {
  free: { value: "No cost", cloud: "Free tier, if you clean up" },
  small: { value: "Small cost", cloud: "A little, while resources run" },
} as const;

/** The card at the top: time, where it runs, cost, video, goal, before you start, the lesson to watch first. */
export function LabSummaryCard({
  guide,
  minutes,
  platform,
  cost,
  hasVideo,
  watchFirst,
  beforeInCard,
  showProgress,
}: {
  guide: LabGuide;
  minutes: number | null;
  platform: LabPlatform | null;
  cost: "free" | "small" | null;
  hasVideo: boolean;
  watchFirst: { title: string; href: string } | null;
  beforeInCard: boolean;
  showProgress: boolean;
}) {
  const costText = cost ? COST_TEXT[cost] : null;
  return (
    <section aria-label="About this lab" className="overflow-hidden rounded-[16px] border border-border bg-surface">
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        {guide.goal && (
          <div className="flex flex-col gap-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-muted">Goal</h2>
            <TextLesson html={guide.goal.html} className="text-[15px] text-foreground [&_p]:my-0" />
          </div>
        )}
        <dl className="grid grid-cols-2 gap-x-3 gap-y-3.5 md:grid-cols-4">
          <Fact icon={ClockIcon} label="Time" value={minutes ? `About ${minutes} min` : "At your own pace"} />
          {platform && <Fact icon={PLATFORM_ICONS[platform.icon]} label="Runs on" value={platform.label} detail={platform.detail} />}
          {costText && (
            <Fact
              icon={AlertTriangleIcon}
              label="Cost"
              value={costText.value}
              detail={platform?.cloud ? costText.cloud : cost === "free" ? "Nothing to pay" : null}
            />
          )}
          <Fact
            icon={hasVideo ? PlayCircleIcon : VideoOffIcon}
            label="Video"
            value={hasVideo ? "Walkthrough above" : "Written guide"}
            detail={hasVideo ? "Watch it, then do it yourself" : "No video yet"}
          />
        </dl>
        {guide.where && (
          <div className="rounded-[12px] bg-foreground/[0.035] px-3.5 py-2.5">
            <h2 className="sr-only">Where and cost</h2>
            <TextLesson html={guide.where.html} className="max-w-none text-[13px] leading-relaxed text-foreground/80 [&_p]:my-0" />
          </div>
        )}
        {(watchFirst || (guide.before && beforeInCard)) && (
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
            {guide.before && beforeInCard ? (
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-muted">Before you start</h2>
                <TextLesson html={guide.before.html} className="text-[14px] [&_p]:my-1 [&_ul]:my-1" />
              </div>
            ) : guide.before ? (
              <p className="text-[13px] text-muted">
                <a href="#lab-before" className="font-semibold text-accent underline-offset-2 hover:underline">
                  Before you start
                </a>{" "}
                has a few things to set up first.
              </p>
            ) : (
              <span />
            )}
            {watchFirst && (
              <Link
                href={watchFirst.href}
                className="group flex min-h-11 items-center gap-3 rounded-[12px] border border-border bg-background px-3 py-2 transition-colors hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:max-w-72"
              >
                <BookOpenIcon className="h-4 w-4 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Watch first</span>
                  <span className="block truncate text-[13px] font-semibold text-foreground group-hover:text-accent">{watchFirst.title}</span>
                </span>
              </Link>
            )}
          </div>
        )}
      </div>
      {showProgress && (
        <div className="border-t border-border bg-background/40 px-4 py-3 sm:px-5 print:hidden">
          <LabProgressBar />
        </div>
      )}
    </section>
  );
}

/** LU-04: labs in a cloud account that leave something to delete. */
export function CostWarning({ cloud, items }: { cloud: string; items: number }) {
  return (
    <aside
      aria-label="Cost and clean-up"
      className="flex items-start gap-3 rounded-[14px] border border-warning/35 bg-warning/[0.07] px-4 py-3 text-[14px]"
    >
      <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
      <p className="text-foreground/85">
        <strong className="text-foreground">This lab uses your own {cloud} account.</strong> Some resources cost money
        while they run, so finish with the{" "}
        <a href="#lab-cleanup" className="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover">
          {items > 1 ? `clean-up (${items} items)` : "clean-up"}
        </a>
        . If you stop halfway, do the clean-up anyway.
      </p>
    </aside>
  );
}

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-32 text-[18px] font-bold leading-snug tracking-tight text-foreground">
      {children}
    </h2>
  );
}

function CollapsibleSection({ section, title, hint, tone }: { section: GuideSection; title: string; hint: string; tone: "neutral" | "answer" }) {
  return (
    <details
      id={section.anchor}
      className={`lab-details group scroll-mt-32 rounded-[14px] border ${tone === "answer" ? "border-accent/30 bg-accent/[0.04]" : "border-border bg-surface"}`}
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-[14px] px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <span className="flex-1">
          <span className="block text-[15px] font-semibold text-foreground">{title}</span>
          <span className="block text-[12px] text-muted">{hint}</span>
        </span>
        <Chevron />
      </summary>
      <div className="px-4 pb-4">
        <TextLesson html={section.html} />
      </div>
    </details>
  );
}

/** One part of the guide, by kind. */
export function GuidePart({ section, guide, checklist }: { section: GuideSection; guide: LabGuide; checklist: boolean }) {
  switch (section.kind) {
    case "step":
      return (
        <section id={section.anchor} aria-labelledby={`${section.anchor}-h`} className="scroll-mt-32 border-t border-border pt-6 first:border-t-0 first:pt-0">
          <div className="mb-3 flex flex-wrap items-start gap-x-3 gap-y-2">
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[14px] font-bold tabular-nums text-accent-foreground print:border print:border-black print:bg-white print:text-black"
            >
              {section.number}
            </span>
            <h2 id={`${section.anchor}-h`} className="min-w-0 flex-1 basis-48 pt-0.5 text-[18px] font-bold leading-snug tracking-tight text-foreground">
              <span className="sr-only">Step {section.number}: </span>
              {checklist && <span className="lab-print-tick hidden print:inline" aria-hidden="true" />}
              {section.label}
            </h2>
            {checklist && <StepTick stepKey={section.key} label={section.label} />}
          </div>
          <TextLesson html={section.html} />
        </section>
      );
    case "check":
      return (
        <CheckDetails id={section.anchor} title={section.title || "Check your work"}>
          <TextLesson html={section.html} />
        </CheckDetails>
      );
    case "troubleshoot":
      return <CollapsibleSection section={section} title={section.title || "Troubleshooting"} hint="If something goes wrong" tone="neutral" />;
    case "answer":
      return <CollapsibleSection section={section} title={section.title || "Model answer"} hint="Try it yourself first, then compare" tone="answer" />;
    case "cleanup":
      return (
        <section
          id={section === guide.cleanup ? "lab-cleanup" : section.anchor}
          aria-labelledby={`${section.anchor}-h`} className="scroll-mt-32 flex flex-col gap-3 rounded-[16px] border border-border bg-surface p-4 sm:p-5">
          <SectionHeading id={`${section.anchor}-h`}>{section.title || "Clean up"}</SectionHeading>
          {guide.nothingToCleanUp ? (
            <TextLesson html={section.html} className="[&_p]:my-1" />
          ) : (
            <>
              {guide.cleanupBeforeHtml && <TextLesson html={guide.cleanupBeforeHtml} className="[&_p]:my-1" />}
              {guide.cleanupItems.length > 0 && !(guide.cleanupItems.length === 1 && guide.cleanupItems[0].key === "c-all") ? (
                <div className="print:hidden">
                  <CleanupChecklist items={guide.cleanupItems} />
                </div>
              ) : null}
              {/* Print: the list as written, with boxes to tick by hand. */}
              {guide.cleanupItems.length > 0 && guide.cleanupItems[0].key !== "c-all" && (
                <ol className="hidden list-none pl-0 print:block">
                  {guide.cleanupItems.map((i) => (
                    <li key={i.key} className="lab-print-tick my-1" dangerouslySetInnerHTML={{ __html: i.html }} />
                  ))}
                </ol>
              )}
              {guide.cleanupAfterHtml && <TextLesson html={guide.cleanupAfterHtml} className="[&_p]:my-1" />}
              {guide.cleanupItems.length === 1 && guide.cleanupItems[0].key === "c-all" && (
                <div className="print:hidden">
                  <CleanupChecklist items={guide.cleanupItems} />
                </div>
              )}
            </>
          )}
        </section>
      );
    default:
      return (
        <section id={section.anchor} className="scroll-mt-32 flex flex-col gap-3 border-t border-border pt-6 first:border-t-0 first:pt-0">
          {section.title && <SectionHeading id={`${section.anchor}-h`}>{section.title}</SectionHeading>}
          <TextLesson html={section.html} />
        </section>
      );
  }
}
