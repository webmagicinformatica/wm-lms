"use client";

import Link from "next/link";
import { useState } from "react";

import { setLessonProgressAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { Certificate, MilestoneStudent } from "@/lib/types";
import { CheckCircleIcon, TrophyIcon } from "@/components/ui/icons";

export function LessonCompleteToggle({
  lessonId,
  courseId,
  initialCompleted,
}: {
  lessonId: string;
  courseId: string;
  initialCompleted: boolean;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [saving, setSaving] = useState(false);
  const [newCertificates, setNewCertificates] = useState<Certificate[]>([]);
  const [newMilestones, setNewMilestones] = useState<MilestoneStudent[]>([]);

  async function toggle() {
    const next = !completed;
    setSaving(true);
    setCompleted(next);
    try {
      const result = await setLessonProgressAction(lessonId, courseId, next);
      setNewCertificates(result.certificates_issued);
      setNewMilestones(result.milestones_awarded);
    } catch {
      setCompleted(!next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={toggle}
        disabled={saving}
        className={`flex w-fit items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
          completed
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
            : "border-border text-foreground hover:bg-surface"
        }`}
      >
        <CheckCircleIcon className="h-4 w-4" />
        {completed ? "Completed" : "Mark as complete"}
      </button>

      {newCertificates.length > 0 && (
        <div className="flex flex-col gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm">
          {newCertificates.map((certificate) => (
            <div key={certificate.id} className="flex items-center gap-2">
              <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
              <span>
                Congratulations! You earned a certificate for{" "}
                <span className="font-semibold">{certificate.title}</span>.
              </span>
            </div>
          ))}
          <Link href="/student/certificates" className="w-fit text-accent underline hover:text-accent-hover">
            View my certificates
          </Link>
        </div>
      )}

      {newMilestones.length > 0 && (
        <div className="flex flex-col gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm">
          {newMilestones.map((milestone) => (
            <div key={milestone.id} className="flex items-center gap-2">
              <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
              <span>
                Milestone unlocked: <span className="font-semibold">{milestone.title}</span> (+
                {milestone.points} points)
              </span>
            </div>
          ))}
          <Link href="/student/milestones" className="w-fit text-accent underline hover:text-accent-hover">
            View my milestones
          </Link>
        </div>
      )}
    </div>
  );
}
