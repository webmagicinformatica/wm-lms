import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import type { MockReadinessAttempt } from "@/lib/mock-tests";
import { ExamRunner } from "@/components/mock-tests/exam-runner";

export const metadata: Metadata = { title: "Readiness check", robots: { index: false, follow: false } };

/** The free 15-question readiness check, on the same focused exam screen as
 * a full exam (no site header or footer, see site-chrome.tsx). Once
 * submitted or timed out, it's the result page. */
export default async function ReadinessCheckPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  const { id } = await params;
  const attempt = await apiFetchOrNotFound<MockReadinessAttempt>(`/api/mock-readiness/${id}`);
  if (attempt.submitted_at !== null) redirect(`/mock-tests/readiness/${id}`);
  return (
    <ExamRunner
      key={attempt.id}
      kind="readiness"
      attempt={{
        id: attempt.id,
        exam_title: `${attempt.exam_code} readiness check`,
        exam_code: attempt.exam_code,
        certification_slug: attempt.certification_slug,
        deadline_at: attempt.deadline_at,
        server_now: attempt.server_now,
        answers: attempt.answers,
        flagged: [],
        questions: attempt.questions,
      }}
    />
  );
}
