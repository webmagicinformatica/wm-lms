"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { CompleteAndContinue } from "@/components/lesson-viewer/complete-and-continue";
import { CleanupChecklist, useCleanupLeft, useLabChecklist } from "@/components/lab/lab-checklist";
import { enhanceCodeBlocks } from "@/components/lesson-viewer/text-lesson";
import { CheckCircleIcon, PrinterIcon } from "@/components/ui/icons";

/**
 * "Finished this lab?" (P10-22) with the LU-02/04 sync: marking the lab done ticks every step, and when clean-up
 * items are still unticked the page stays and shows the clean-up checklist with a Continue link instead of moving
 * straight on, so nothing is left running in the learner's cloud account.
 */
export function LabFinish({
  labId,
  courseId,
  nextHref,
  nextLabel,
  reviewHref,
  cleanupItems,
  cloud,
  signedIn,
  loginHref,
}: {
  labId: string;
  courseId: string;
  nextHref: string | null;
  nextLabel: string | null;
  reviewHref: string;
  cleanupItems: { key: string; html: string }[];
  cloud: string | null;
  signedIn: boolean;
  loginHref: string;
}) {
  const { steps, stepKeys, completed, setCompleted, tickAllSteps } = useLabChecklist();
  const cleanupLeft = useCleanupLeft();
  const [justDone, setJustDone] = useState(false);
  const allTicked = stepKeys.length > 0 && stepKeys.every((k) => steps.has(k));
  const left = stepKeys.length - stepKeys.filter((k) => steps.has(k)).length;

  return (
    <section
      id="lab-finish"
      aria-labelledby="lab-finish-title"
      className={`flex flex-col gap-4 rounded-[16px] border p-4 sm:p-5 print:hidden ${
        completed ? "border-success/35 bg-success/5" : allTicked ? "border-accent/50 bg-accent/5 ring-2 ring-accent/20" : "border-border bg-surface"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex min-w-[min(100%,14rem)] flex-1 flex-col gap-0.5">
          <h2 id="lab-finish-title" className="flex items-center gap-2 text-[16px] font-semibold text-foreground">
            {completed && <CheckCircleIcon className="h-5 w-5 text-success" />}
            {completed ? "You finished this lab" : allTicked ? "All steps ticked: mark the lab done" : "Finished this lab?"}
          </h2>
          <p className="text-[13px] text-muted">
            {completed
              ? "It counts toward your course progress and certificate."
              : stepKeys.length > 0 && left > 0
                ? `${left} step${left === 1 ? "" : "s"} not ticked yet. Labs count toward your course progress and certificate.`
                : "Labs count toward your course progress and certificate."}
          </p>
        </div>
        {signedIn ? (
          <CompleteAndContinue
            kind="lab"
            lessonId={labId}
            courseId={courseId}
            initialCompleted={completed}
            nextHref={nextHref}
            reviewHref={reviewHref}
            onCompletedChange={(done) => {
              setCompleted(done);
              if (done) {
                tickAllSteps();
                setJustDone(true);
              } else setJustDone(false);
            }}
            shouldStay={() => cleanupLeft > 0}
          />
        ) : (
          <Link
            href={loginHref}
            className="inline-flex min-h-11 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            Sign in to save your progress
          </Link>
        )}
      </div>

      {completed && cleanupItems.length > 0 && (justDone || cleanupLeft > 0) && (
        <div className="flex flex-col gap-3 rounded-[12px] border border-warning/35 bg-warning/5 p-3.5">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-[15px] font-semibold text-foreground">
              {cleanupLeft > 0 ? "Before you go: clean up" : "All cleaned up"}
            </h3>
            <p className="text-[13px] text-muted" role="status">
              {cleanupLeft > 0
                ? cloud
                  ? `Delete what this lab created so nothing keeps running in your ${cloud} account. ${cleanupLeft} left.`
                  : `Tidy up what this lab created. ${cleanupLeft} left.`
                : "Nothing is left running from this lab."}
            </p>
          </div>
          <GuideCodeBlocks>
            <CleanupChecklist items={cleanupItems} />
          </GuideCodeBlocks>
          <div className="flex flex-wrap items-center gap-3">
            {nextHref && (
              <Link
                href={nextHref}
                className={`inline-flex min-h-11 items-center rounded-[10px] px-4 text-sm font-semibold transition-colors ${
                  cleanupLeft > 0
                    ? "border border-border text-foreground hover:bg-surface"
                    : "bg-accent text-accent-foreground hover:bg-accent-hover"
                }`}
              >
                {cleanupLeft > 0 ? "Continue anyway" : "Continue"}
                {nextLabel ? <span className="sr-only">: {nextLabel}</span> : null}
              </Link>
            )}
            <a href="#lab-cleanup" className="text-[13px] font-semibold text-accent underline-offset-2 hover:underline">
              See the clean-up steps in full
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

/** "Check your work" opens by itself once every step is ticked (it stays the reader's to close). */
export function CheckDetails({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const { steps, stepKeys } = useLabChecklist();
  const ref = useRef<HTMLDetailsElement>(null);
  const allTicked = stepKeys.length > 0 && stepKeys.every((k) => steps.has(k));
  const was = useRef(allTicked);
  useEffect(() => {
    if (allTicked && !was.current && ref.current) ref.current.open = true;
    was.current = allTicked;
  }, [allTicked]);
  return (
    <details ref={ref} id={id} className="lab-details group scroll-mt-32 rounded-[14px] border border-success/30 bg-success/[0.04]">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-[14px] px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <CheckCircleIcon className="h-5 w-5 shrink-0 text-success" />
        <span className="flex-1">
          <span className="block text-[15px] font-semibold text-foreground">{title}</span>
          <span className="block text-[12px] text-muted">What done looks like</span>
        </span>
        <Chevron />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

export function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** LU-09: print or save as PDF. The print view opens every collapsed section first. */
export function PrintLabButton() {
  useEffect(() => {
    const opened: HTMLDetailsElement[] = [];
    const before = () => {
      document.querySelectorAll<HTMLDetailsElement>("details.lab-details:not([open])").forEach((d) => {
        d.open = true;
        opened.push(d);
      });
    };
    const after = () => {
      opened.splice(0).forEach((d) => (d.open = false));
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="hidden min-h-10 items-center gap-2 rounded-[10px] border border-border bg-surface px-3 text-[13px] font-semibold text-foreground transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:inline-flex print:hidden"
    >
      <PrinterIcon className="h-4 w-4 text-muted" />
      Print or save as PDF
    </button>
  );
}

/** Adds the language label and Copy button to code blocks inside server-rendered guide parts. */
export function GuideCodeBlocks({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? enhanceCodeBlocks(ref.current) : undefined), []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
