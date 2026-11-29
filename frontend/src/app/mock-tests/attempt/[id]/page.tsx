import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import type { MockAttempt } from "@/lib/mock-tests";
import { ExamRunner } from "@/components/mock-tests/exam-runner";

export const metadata: Metadata = { title: "Mock exam", robots: { index: false, follow: false } };

/** The exam itself (a focused screen: no site header or footer, see
 * site-chrome.tsx). Once submitted -- or timed out -- it's the result page. */
export default async function MockAttemptPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  const { id } = await params;
  const attempt = await apiFetchOrNotFound<MockAttempt>(`/api/mock-attempts/${id}`);
  if (attempt.submitted_at !== null) redirect(`/mock-tests/result/${id}`);
  return <ExamRunner key={attempt.id} attempt={attempt} />;
}
