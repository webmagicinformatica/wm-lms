import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/admin/course-studio/ui";
import { BuildReview } from "@/components/admin/path-ai/build-review";
import { Banner, PausedBanner, ProposalChip, ProposalMeta, WorkingCard } from "@/components/admin/path-ai/parts";
import { StartWithAiForm } from "@/components/admin/path-ai/start-with-ai-form";
import { apiFetchOrNotFound } from "@/lib/api-client";
import {
  KIND_META,
  PATH_AI_API,
  editHref,
  isPaused,
  isProposalLive,
  newHref,
  type BuildProposal,
  type PathKind,
  type Proposal,
} from "@/lib/path-ai";

/**
 * /admin/{learning-paths,certifications}/new/ai/[proposalId]: the build
 * proposal while the AI works (refreshes itself), then the editable review.
 */
export async function ProposalReviewPage({ kind, proposalId }: { kind: PathKind; proposalId: string }) {
  const proposal = await apiFetchOrNotFound<Proposal<BuildProposal>>(`${PATH_AI_API}/proposals/${proposalId}`);
  if (proposal.kind !== kind || proposal.action !== "build") notFound();
  const meta = KIND_META[kind];
  const live = isProposalLive(proposal.status);

  return (
    <AdminPage
      title={
        <span className="break-words">
          {proposal.status === "ready" && proposal.proposal?.title ? proposal.proposal.title : `New ${meta.noun} with AI`}
        </span>
      }
      description={
        <div className="flex flex-col gap-2">
          <nav aria-label="Breadcrumb">
            <Link href={newHref(kind)} className="inline-flex min-h-10 items-center text-accent hover:text-accent-hover sm:min-h-0">
              ← New {meta.noun}
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <ProposalChip proposal={proposal} />
            {proposal.goal && <span className="min-w-0 break-words">Goal: {proposal.goal}</span>}
          </div>
          <ProposalMeta proposal={proposal} />
        </div>
      }
    >
      <AutoRefresh active={live} intervalMs={4000} />

      <PausedBanner proposal={proposal} />
      {live && !isPaused(proposal) && (
        <WorkingCard
          title={
            proposal.status === "queued"
              ? "Waiting for the studio to pick this up…"
              : kind === "certification"
                ? "The AI is planning the certification track…"
                : "The AI is planning the learning path…"
          }
        >
          <ol className="grid grid-cols-1 gap-2 text-sm text-muted sm:grid-cols-3">
            <li className="rounded-lg border border-border bg-background px-3 py-2">1. Matches our published and coming-soon courses</li>
            <li className="rounded-lg border border-border bg-background px-3 py-2">2. Orders them in stages and writes the copy</li>
            <li className="rounded-lg border border-border bg-background px-3 py-2">3. Lists the courses we don&apos;t have yet</li>
          </ol>
        </WorkingCard>
      )}

      {proposal.status === "failed" && (
        <>
          <Banner tone="danger">
            <strong className="font-semibold">The AI couldn&apos;t finish this.</strong> {proposal.error ?? "Please try again."}
          </Banner>
          <div className="max-w-2xl">
            <StartWithAiForm kind={kind} defaultGoal={proposal.goal ?? ""} compact />
          </div>
        </>
      )}

      {proposal.status === "discarded" && (
        <Banner tone="info">
          This suggestion was discarded.{" "}
          <Link href={newHref(kind)} className="font-medium text-accent underline">
            Start a new one
          </Link>
          .
        </Banner>
      )}

      {proposal.status === "applied" && (
        <Banner tone="success">
          <span className="flex flex-wrap items-center gap-3">
            <span>This suggestion was already used to create a draft {meta.noun}.</span>
            {proposal.target_id && (
              <Link href={editHref(kind, proposal.target_id)} className={BTN_PRIMARY}>
                Open the editor
              </Link>
            )}
          </span>
        </Banner>
      )}

      {proposal.status === "ready" && proposal.proposal && (
        <BuildReview proposalId={proposal.id} kind={kind} proposal={proposal.proposal} />
      )}
      {proposal.status === "ready" && !proposal.proposal && (
        <Banner tone="danger">
          The proposal came back empty.{" "}
          <Link href={newHref(kind)} className={`${BTN_SECONDARY} ml-2`}>
            Start again
          </Link>
        </Banner>
      )}
    </AdminPage>
  );
}
