import type { Metadata } from "next";

import { ProposalReviewPage } from "@/components/admin/path-ai/proposal-review-page";
import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "New certification with AI" };

export default async function Page({ params }: { params: Promise<{ proposalId: string }> }) {
  await requireRole("ADMIN");
  const { proposalId } = await params;
  return <ProposalReviewPage kind="certification" proposalId={proposalId} />;
}
