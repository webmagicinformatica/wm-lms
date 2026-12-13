/**
 * Small pieces shared by the path and certification AI screens (Phase 8c).
 * No "use client": server pages and client components both use these.
 */
import { CARD, INPUT } from "@/components/admin/course-studio/ui";
import { formatDate, inr, num } from "@/lib/course-studio";
import Link from "next/link";

import { CHIP_CLASS, PROPOSAL_STATUS, isPaused, type Proposal } from "@/lib/path-ai";

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent ${className}`}
    />
  );
}

export function Banner({ tone, children }: { tone: "warning" | "danger" | "info" | "success"; children: React.ReactNode }) {
  const cls = {
    warning: "border-warning/30 bg-warning/10 text-warning",
    danger: "border-danger/30 bg-danger/10 text-danger",
    success: "border-success/30 bg-success/10 text-success",
    info: "border-border bg-surface text-foreground",
  }[tone];
  return (
    <div
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm ${cls}`}
    >
      {children}
    </div>
  );
}

export function ProposalChip({ proposal }: { proposal: Pick<Proposal, "status" | "error"> }) {
  if (isPaused(proposal)) return <span className={CHIP_CLASS.warn}>Paused</span>;
  const meta = PROPOSAL_STATUS[proposal.status] ?? PROPOSAL_STATUS.failed;
  return (
    <span className={meta.className}>
      {meta.live && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {meta.label}
    </span>
  );
}

/** "Started 13 Dec, 4:05 pm · ₹3.20" under a proposal. */
export function ProposalMeta({ proposal }: { proposal: Pick<Proposal, "created_at" | "cost_inr"> }) {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
      <span>Started {formatDate(proposal.created_at, true)}</span>
      {num(proposal.cost_inr) > 0 && (
        <span>
          Cost <span className="tabular-nums text-foreground">{inr(proposal.cost_inr)}</span>
        </span>
      )}
    </p>
  );
}

/** The card shown while a proposal is queued or running (the page refreshes itself). */
export function WorkingCard({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className={`${CARD} flex flex-col gap-4`} aria-live="polite">
      <div className="flex items-start gap-3">
        <Spinner className="mt-0.5 h-5 w-5" />
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm text-muted">Usually under a minute. This updates itself; you can leave and come back.</p>
        </div>
      </div>
      {children}
    </div>
  );
}

/** Heading row for a panel card: icon bubble, title, text and an optional slot on the right. */
export function PanelHeader({
  icon,
  title,
  id,
  children,
  aside,
}: {
  icon: React.ReactNode;
  title: string;
  id?: string;
  children?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start gap-3">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
        {icon}
      </span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
        {children && <div className="text-sm text-muted">{children}</div>}
      </div>
      {aside && <div className="flex flex-wrap items-center gap-2">{aside}</div>}
    </div>
  );
}

/** The studio's input style with a 40px minimum height for touch. */
export const FIELD = `${INPUT} min-h-10`;

/** A queued proposal held back by a spend limit: it starts by itself once the limit resets or is raised. */
export function PausedBanner({ proposal }: { proposal: Pick<Proposal, "status" | "error"> }) {
  if (!isPaused(proposal)) return null;
  return (
    <Banner tone="warning">
      <strong className="font-semibold">{/^paused/i.test(proposal.error ?? "") ? proposal.error : `Paused: ${proposal.error}`}</strong>{" "}
      Nothing is lost; it starts by itself when the limit resets, or raise the limit in{" "}
      <Link href="/admin/course-studio/settings" className="font-medium underline">
        Studio settings
      </Link>
      .
    </Banner>
  );
}
