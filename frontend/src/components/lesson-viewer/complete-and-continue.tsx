"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { setLessonProgressAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { Certificate, MilestoneStudent } from "@/lib/types";
import { CheckCircleIcon, ChevronRightIcon, TrophyIcon } from "@/components/ui/icons";
import { VIDEO_ENDED_EVENT } from "@/components/lesson-viewer/video-embed";

/** The lesson's main action, in the "Next" spot:
 * - not done yet: "Complete & continue" marks the lesson done and moves on
 *   (or just "Mark as complete" on the last item);
 * - done: a "Completed" chip (click to undo) and a plain "Next" link.
 * When the lesson's video plays to the end it's marked done automatically
 * and the page refreshes, so the rating prompt appears. A new certificate or
 * milestone is shown here instead of navigating away, so it isn't missed. */
export function CompleteAndContinue({
  lessonId,
  courseId,
  initialCompleted,
  nextHref,
  nextTitle,
}: {
  lessonId: string;
  courseId: string;
  initialCompleted: boolean;
  nextHref: string | null;
  nextTitle: string | null;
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
      const result = await setLessonProgressAction(lessonId, courseId, next);
      setCertificates(result.certificates_issued);
      setMilestones(result.milestones_awarded);
      return result.certificates_issued.length + result.milestones_awarded.length > 0;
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
      if (nextHref && !celebrated) router.push(nextHref);
      else router.refresh();
    } catch {
      /* state already rolled back */
    }
  }

  // Video finished -> mark done (once) and stay, so the student can rate it.
  useEffect(() => {
    async function onEnded() {
      if (completedRef.current) return;
      try {
        await save(true);
        router.refresh();
      } catch {
        /* ignore */
      }
    }
    window.addEventListener(VIDEO_ENDED_EVENT, onEnded);
    return () => window.removeEventListener(VIDEO_ENDED_EVENT, onEnded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  const primary =
    "group flex min-w-0 items-center gap-3 rounded-lg bg-accent px-3 py-2 text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60 sm:px-4";

  return (
    <div className="flex flex-col items-end gap-3">
      <div className="flex items-center gap-2">
        {completed && (
          <button
            type="button"
            onClick={() => save(false).then(() => router.refresh()).catch(() => {})}
            disabled={saving}
            title="Mark as not done"
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-600 transition-colors hover:bg-emerald-500/15 disabled:opacity-60 dark:text-emerald-400"
          >
            <CheckCircleIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Completed</span>
          </button>
        )}

        {!completed ? (
          <button type="button" onClick={completeAndContinue} disabled={saving} className={primary}>
            <CheckCircleIcon className="h-4 w-4 shrink-0" />
            <span className="flex min-w-0 flex-col text-left">
              <span className="text-sm font-semibold">{nextHref ? "Complete & continue" : "Mark as complete"}</span>
              {nextTitle && <span className="hidden max-w-[16rem] truncate text-xs opacity-80 sm:block">Next: {nextTitle}</span>}
            </span>
            {nextHref && <ChevronRightIcon className="h-4 w-4 shrink-0" />}
          </button>
        ) : nextHref ? (
          <Link href={nextHref} aria-label={`Next: ${nextTitle}`} className={primary}>
            <span className="flex min-w-0 flex-col text-right">
              <span className="text-xs opacity-80">Next</span>
              <span className="hidden max-w-[16rem] truncate text-sm font-semibold sm:block">{nextTitle}</span>
            </span>
            <ChevronRightIcon className="h-4 w-4 shrink-0" />
          </Link>
        ) : null}
      </div>

      {(certificates.length > 0 || milestones.length > 0) && (
        <div className="flex w-full max-w-md flex-col gap-2 rounded-lg border border-accent/30 bg-accent/5 p-3 text-sm">
          {certificates.map((certificate) => (
            <div key={certificate.id} className="flex items-center gap-2">
              <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
              <span>
                Congratulations! You earned a certificate for <span className="font-semibold">{certificate.title}</span>.
              </span>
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
          <div className="flex gap-4">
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
    </div>
  );
}
