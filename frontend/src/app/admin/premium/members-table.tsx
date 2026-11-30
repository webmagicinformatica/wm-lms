import Link from "next/link";

import { SortableHeader } from "@/components/admin/sortable-header";
import type { SortDirection } from "@/lib/admin-list-params";
import { MemberActions } from "./member-actions";
import {
  AUTOPAY_LABELS,
  formatDay,
  PERIOD_LABELS,
  type MemberOnboarding,
  type MemberStatus,
  type PremiumMember,
} from "./premium-shared";

const STATUS: Record<MemberStatus, { label: string; tone: string }> = {
  active: { label: "Active", tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  expiring: { label: "Expiring", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  expired: { label: "Expired", tone: "bg-background text-muted ring-1 ring-inset ring-border" },
  cancelled: { label: "Cancelled", tone: "bg-red-500/10 text-red-700 dark:text-red-400" },
};

const ONBOARDING: Record<MemberOnboarding, { label: string; tone: string }> = {
  done: { label: "Done", tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  started: { label: "Started", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  skipped: { label: "Skipped", tone: "bg-background text-muted ring-1 ring-inset ring-border" },
  not_started: { label: "Not started", tone: "bg-red-500/10 text-red-700 dark:text-red-400" },
};

const PILL = "inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium";

function day(iso: string | null): string {
  return iso ? formatDay(iso) : "No end date";
}

/** A cancelled pass ended when it was cancelled, not on its old end date. */
function endDay(m: PremiumMember): string {
  return m.cancelled_at ? day(m.cancelled_at) : day(m.ends);
}

function daysLeft(m: PremiumMember): string {
  if (m.status === "expired" || m.status === "cancelled") return "–";
  if (m.days_left === null) return "No end";
  return m.days_left === 1 ? "1 day" : `${m.days_left} days`;
}

function Period({ m }: { m: PremiumMember }) {
  const title = m.total_days === null ? "No end date" : `${m.total_days} days from start to end`;
  if (m.autopay) {
    const badge = AUTOPAY_LABELS[m.autopay];
    return (
      <span className="flex flex-col items-start gap-1" title={title}>
        <span className={`${PILL} ${badge.tone}`}>{badge.label}</span>
        {m.next_charge_at && <span className="text-xs text-muted">Next charge {day(m.next_charge_at)}</span>}
      </span>
    );
  }
  return <span title={title}>{PERIOD_LABELS[m.period]}</span>;
}

function Source({ m }: { m: PremiumMember }) {
  return (
    <span>
      {m.source === "paid" ? "Paid" : "Granted"}
      {m.passes_bought > 1 && <span className="block text-xs text-muted">{m.passes_bought} passes bought</span>}
      {(m.autopay_payments ?? 0) > 0 && (
        <span className="block text-xs text-muted">
          {m.autopay_payments === 1 ? "1 monthly payment" : `${m.autopay_payments} monthly payments`}
        </span>
      )}
    </span>
  );
}

function Learner({ m }: { m: PremiumMember }) {
  return (
    <div className="min-w-0">
      <Link
        href={`/admin/users/${m.user_id}`}
        className="font-medium text-foreground hover:text-accent hover:underline"
      >
        {m.name}
      </Link>
      <span className="block truncate text-xs text-muted">{m.email}</span>
      {m.target_roles.length > 0 && (
        <span className="block truncate text-xs text-muted">
          Goal: {m.target_roles.join(", ")}
        </span>
      )}
    </div>
  );
}

export function PremiumMembersTable({
  members,
  sort,
  basePath,
  searchParams,
  returnTo,
  flash,
}: {
  /** The current ?notice= / ?error=: a new one remounts the Manage dialogs, closing them. */
  flash: string;
  members: PremiumMember[];
  sort: { key: string; dir: SortDirection };
  basePath: string;
  searchParams: Record<string, string | undefined>;
  returnTo: string;
}) {
  const headerProps = { activeKey: sort.key, activeDir: sort.dir, basePath, searchParams, className: "px-2.5 py-2.5" };
  const th = "px-2.5 py-2.5 font-medium";

  return (
    <>
      {/* Phone: one card per member. */}
      <ul className="flex flex-col gap-3 md:hidden">
        {members.map((m) => (
          <li key={m.subscription_id} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <Learner m={m} />
              <span className={`${PILL} ${STATUS[m.status].tone}`}>{STATUS[m.status].label}</span>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-xs text-muted">Period</dt>
                <dd><Period m={m} /></dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Days left</dt>
                <dd>{daysLeft(m)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Started</dt>
                <dd>{day(m.started)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Ends</dt>
                <dd>{endDay(m)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Source</dt>
                <dd><Source m={m} /></dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Onboarding</dt>
                <dd>
                  <span className={`${PILL} ${ONBOARDING[m.onboarding].tone}`}>{ONBOARDING[m.onboarding].label}</span>
                </dd>
              </div>
            </dl>
            <MemberActions key={`${m.ends}-${m.status}-${flash}`} m={m} returnTo={returnTo} />
          </li>
        ))}
      </ul>

      {/* Tablet and up: the table. */}
      <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface md:block">
        <table className="w-full min-w-[920px] text-left text-sm">
          <caption className="sr-only">Premium members</caption>
          <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <tr>
              <SortableHeader label="Learner" sortKey="email" defaultDir="asc" {...headerProps} />
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={th}>Period</th>
              <SortableHeader label="Started" sortKey="started" {...headerProps} />
              <SortableHeader label="Ends" sortKey="ends" defaultDir="asc" {...headerProps} />
              <th scope="col" className={th}>Days left</th>
              <th scope="col" className={th}>Source</th>
              <th scope="col" className={th}>Onboarding</th>
              <th scope="col" className={th}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border align-top">
            {members.map((m) => (
              <tr key={m.subscription_id} className="hover:bg-background/60">
                <td className="max-w-[220px] px-2.5 py-3">
                  <Learner m={m} />
                </td>
                <td className="px-2.5 py-3">
                  <span className={`${PILL} ${STATUS[m.status].tone}`}>{STATUS[m.status].label}</span>
                </td>
                <td className="whitespace-nowrap px-2.5 py-3"><Period m={m} /></td>
                <td className="whitespace-nowrap px-2.5 py-3 text-muted">{day(m.started)}</td>
                <td className="whitespace-nowrap px-2.5 py-3 text-muted">{endDay(m)}</td>
                <td
                  className={`whitespace-nowrap px-2.5 py-3 tabular-nums ${
                    m.status === "expiring" ? "font-medium text-amber-700 dark:text-amber-400" : ""
                  }`}
                >
                  {daysLeft(m)}
                </td>
                <td className="whitespace-nowrap px-2.5 py-3"><Source m={m} /></td>
                <td className="px-2.5 py-3">
                  <span className={`${PILL} ${ONBOARDING[m.onboarding].tone}`}>{ONBOARDING[m.onboarding].label}</span>
                </td>
                <td className="px-2.5 py-3">
                  <MemberActions key={`${m.ends}-${m.status}-${flash}`} m={m} returnTo={returnTo} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
