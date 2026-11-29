import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import type { MockAttempt } from "@/lib/mock-tests";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import { ExamResult } from "@/components/mock-tests/exam-result";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";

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
  const [attempt, premium] = await Promise.all([
    apiFetchOrNotFound<MockAttempt>(`/api/mock-attempts/${id}`),
    getPremiumStatus(),
  ]);
  if (attempt.submitted_at === null) redirect(`/mock-tests/attempt/${id}`);
  // Learners without Premium (when it's on for the site) see one prompt after the score.
  const upsell =
    premium && shouldUpsell(premium) ? (
      <UpgradeNudge
        title="Practise every exam with Premium"
        perks={[
          "Every certification mock test pack included",
          "AI assistant to explain what you got wrong",
          "Jobs that match the certification you're preparing for",
        ]}
        price={`${rupees(premium.monthly_price)} / 30 days`}
        from="mock-result"
      />
    ) : null;
  return <ExamResult attempt={attempt} filter={show === "wrong" ? "wrong" : "all"} upsell={upsell} />;
}
