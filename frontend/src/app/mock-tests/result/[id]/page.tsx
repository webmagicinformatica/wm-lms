import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import type { MockAttempt } from "@/lib/mock-tests";
import { ExamResult } from "@/components/mock-tests/exam-result";

export const metadata: Metadata = { title: "Mock exam result", robots: { index: false, follow: false } };

export default async function MockResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ show?: string }>;
}) {
  await requireRole("ADMIN", "STUDENT");
  const [{ id }, { show }] = await Promise.all([params, searchParams]);
  const attempt = await apiFetchOrNotFound<MockAttempt>(`/api/mock-attempts/${id}`);
  if (attempt.submitted_at === null) redirect(`/mock-tests/attempt/${id}`);
  return <ExamResult attempt={attempt} filter={show === "wrong" ? "wrong" : "all"} />;
}
