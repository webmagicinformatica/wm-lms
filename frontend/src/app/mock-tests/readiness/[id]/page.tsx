import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import type { MockReadinessAttempt } from "@/lib/mock-tests";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import { ReadinessResult } from "@/components/mock-tests/readiness-result";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";

export const metadata: Metadata = { title: "Readiness check result", robots: { index: false, follow: false } };

export default async function ReadinessResultPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  const { id } = await params;
  const [attempt, premium] = await Promise.all([
    apiFetchOrNotFound<MockReadinessAttempt>(`/api/mock-readiness/${id}`),
    getPremiumStatus(),
  ]);
  if (attempt.submitted_at === null) redirect(`/mock-tests/check/${id}`);

  // The one prompt on this page, for learners without the full exams.
  let nudge: React.ReactNode = null;
  if (attempt.access === null && attempt.premium_enabled && shouldUpsell(premium)) {
    nudge = (
      <UpgradeNudge
        title={`Unlock ${attempt.full_exam_count} full exams, every explanation and your AI tutor with Premium`}
        perks={[
          `${attempt.full_exam_count} full-length, timed ${attempt.exam_code} exams`,
          "Every answer explained, plus an AI tutor for your mistakes",
          "A study plan built from your weakest domains",
        ]}
        price={premium ? `${rupees(premium.monthly_price)} / 30 days` : undefined}
        from={`mock-${attempt.certification_slug}`}
      />
    );
  } else if (attempt.access === null && !attempt.premium_enabled) {
    // Premium switched off: the full exams are sold on the pack page.
    nudge = (
      <section className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-foreground">Get the full {attempt.exam_code} mock tests</h2>
          <p className="text-sm text-muted">
            {attempt.full_exam_count} full-length, timed exams with every answer explained.
          </p>
        </div>
        <Link
          href={`/mock-tests/${attempt.certification_slug}`}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          See the mock tests
        </Link>
      </section>
    );
  }
  return <ReadinessResult attempt={attempt} nudge={nudge} />;
}
