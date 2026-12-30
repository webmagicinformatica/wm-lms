"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { setLessonProgressAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { setLabProgressAction } from "@/app/courses/[slug]/labs/[labId]/actions";
import { Certificate, MilestoneStudent } from "@/lib/types";
import { CheckCircleIcon, TrophyIcon } from "@/components/ui/icons";
import { VIDEO_ENDED_EVENT } from "@/components/lesson-viewer/video-embed";
import { LinkedInButtons, SHARE_NUDGE } from "@/components/certificate/linkedin-buttons";

/** The lesson's completion button, in the row under the video (primary):
 * - not done yet: "Complete & continue" marks the lesson done and moves on
 *   to the next item (just "Mark complete" on the last item);
 * - done: "Completed — undo" (click to mark it not done again).
 * When the lesson's video plays to the end, or the viewer presses M, it's
 * marked done and the page refreshes (progress and the sidebar tick update)
 * without navigating. A new certificate or milestone is shown on its own row
 * under the title row instead of navigating away, so it isn't missed.
 *
 * Renders as a fragment: the button sits in the (flex-wrap) title row and
 * the celebration takes a full row of it.
 *
 * Labs use it too (P10-22, kind="lab"): a lab counts toward progress once
 * marked done, the same way. */
export function CompleteAndContinue({
  kind = "lesson",
  lessonId,
  courseId,
  initialCompleted,
  nextHref,
  reviewHref,
  onCompletedChange,
  shouldStay,
}: {
  kind?: "lesson" | "lab";
  /** The lesson's or lab's id. */
  lessonId: string;
  courseId: string;
  initialCompleted: boolean;
  nextHref: string | null;
  /** The course page's review form (P5-09), offered once the course is finished. */
  reviewHref?: string;
  /** LU-04: told when the item is marked done or not (the lab page ticks every step and shows the clean-up). */
  onCompletedChange?: (completed: boolean) => void;
  /** LU-04: stay on the page after "Complete & continue" (a lab with clean-up still to do) instead of moving on. */
  shouldStay?: () => boolean;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [saving, setSaving] = useState(false);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [milestones, setMilestones] = useState<MilestoneStudent[]>([]);
  const completedRef = useRef(initialCompleted);

  async function save(next: boolean): Promise<boolean> {
    setSaving(true);
    setCompleted(next);
    completedRef.current = next;
    try {
      const result =
        kind === "lab"
          ? await setLabProgressAction(lessonId, courseId, next)
          : await setLessonProgressAction(lessonId, courseId, next);
      onCompletedChange?.(next);
      setCertificates(result.certificates_issued);
      setMilestones(result.milestones_awarded);
      const celebrated = result.certificates_issued.length + result.milestones_awarded.length > 0;
      return celebrated;
    } catch {
      setCompleted(!next);
      completedRef.current = !next;
      throw new Error("save failed");
    } finally {
      setSaving(false);
    }
  }

  async function completeAndContinue() {
    try {
      const celebrated = await save(true);
      if (nextHref && !celebrated && !shouldStay?.()) router.push(nextHref);
      else router.refresh();
    } catch {
      /* state already rolled back */
    }
  }

  // Video finished or M pressed -> mark done (once) and stay on the page.
  const markDoneInPlace = useEffectEvent(async () => {
    if (completedRef.current) return;
    try {
      await save(true);
      router.refresh();
    } catch {
      /* ignore */
    }
  });

  useEffect(() => {
    function onEnded() {
      // A lab's video is a walkthrough: watching it isn't doing the lab.
      if (kind === "lab") return;
      void markDoneInPlace();
    }
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.key !== "m" && e.key !== "M") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      void markDoneInPlace();
    }
    window.addEventListener(VIDEO_ENDED_EVENT, onEnded);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(VIDEO_ENDED_EVENT, onEnded);
      window.removeEventListener("keydown", onKey);
    };
  }, [lessonId, kind]);

  const btn =
    "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <>
      {completed ? (
        <button
          type="button"
          onClick={() => save(false).then(() => router.refresh()).catch(() => {})}
          disabled={saving}
          title="Mark as not done"
          className={`${btn} border border-success/40 bg-success/10 text-success hover:bg-success/15`}
        >
          <CheckCircleIcon className="h-4 w-4" />
          Completed — undo
        </button>
      ) : (
        <button
          type="button"
          onClick={completeAndContinue}
          disabled={saving}
          className={`${btn} bg-accent text-accent-foreground hover:bg-accent-hover`}
        >
          {nextHref ? "Complete & continue" : "Mark complete"}
        </button>
      )}

      {(certificates.length > 0 || milestones.length > 0) && (
        <div role="status" className="flex basis-full flex-col gap-2 rounded-[14px] border border-accent/30 bg-accent/5 p-3 text-sm">
          {certificates.map((certificate) => (
            <div key={certificate.id} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
                <span>
                  Congratulations! You earned a certificate for <span className="font-semibold">{certificate.title}</span>.
                </span>
              </div>
              <p className="text-muted">{SHARE_NUDGE}</p>
              <LinkedInButtons origin={window.location.origin} certificate={certificate} size="sm" />
            </div>
          ))}
          {milestones.map((milestone) => (
            <div key={milestone.id} className="flex items-center gap-2">
              <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
              <span>
                Milestone unlocked: <span className="font-semibold">{milestone.title}</span> (+{milestone.points} points)
              </span>
            </div>
          ))}
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {certificates.length > 0 && reviewHref && (
              <Link href={reviewHref} className="font-semibold text-accent underline hover:text-accent-hover">
                Rate this course
              </Link>
            )}
            {certificates.length > 0 && (
              <Link href="/student/certificates" className="text-accent underline hover:text-accent-hover">
                View my certificates
              </Link>
            )}
            {milestones.length > 0 && (
              <Link href="/student/milestones" className="text-accent underline hover:text-accent-hover">
                View my milestones
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
