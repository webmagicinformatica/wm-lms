"use client";

import Link from "next/link";

import { SubscriptionAdminRead } from "@/lib/types";
import type { SortDirection } from "@/lib/admin-list-params";
import { formatMoney } from "@/lib/format-money";
import { DownloadIcon } from "@/components/ui/icons";
import { SortableHeader } from "@/components/admin/sortable-header";
import {
  BULK_BUTTON_CLASS,
  BulkActionBar,
  RowCheckbox,
  SelectAllCheckbox,
  useRowSelection,
} from "@/components/admin/table-selection";

function formatDay(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
}

export function AdminSubscriptionsTable({
  subscriptions,
  sort,
  basePath,
  searchParams,
}: {
  subscriptions: SubscriptionAdminRead[];
  sort: { key: string; dir: SortDirection };
  basePath: string;
  searchParams: Record<string, string | undefined>;
}) {
  const selection = useRowSelection(subscriptions.map((s) => s.id));
  const headerProps = { activeKey: sort.key, activeDir: sort.dir, basePath, searchParams, className: "py-2 pr-3" };
  const exportSelectedHref = `/admin/subscriptions/export?${selection.selectedIds
    .map((id) => `ids=${encodeURIComponent(id)}`)
    .join("&")}`;

  return (
    <div className="flex flex-col gap-2">
      <BulkActionBar count={selection.count} onClear={selection.clear}>
        <a href={exportSelectedHref} download className={BULK_BUTTON_CLASS}>
          <DownloadIcon className="h-4 w-4" />
          Export selected
        </a>
      </BulkActionBar>

      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="w-8 py-2 pr-3">
                <SelectAllCheckbox
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected}
                  onChange={selection.toggleAll}
                />
              </th>
              <SortableHeader label="User" sortKey="email" defaultDir="asc" {...headerProps} />
              <th scope="col" className="py-2 pr-3">Plan</th>
              <th scope="col" className="py-2 pr-3">Status</th>
              <th scope="col" className="py-2 pr-3">Source</th>
              <SortableHeader label="Amount" sortKey="amount" {...headerProps} />
              <SortableHeader label="Period ends" sortKey="period_end" {...headerProps} />
              <SortableHeader label="Created" sortKey="date" {...headerProps} />
              <th scope="col" className="py-2 pr-3">Note</th>
              <th scope="col" className="py-2 pr-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map((sub) => (
              <tr
                key={sub.id}
                className={`border-b border-border ${selection.isSelected(sub.id) ? "bg-accent/5" : "hover:bg-surface"}`}
              >
                <td className="py-2 pr-3">
                  <RowCheckbox
                    checked={selection.isSelected(sub.id)}
                    onChange={() => selection.toggle(sub.id)}
                    label={`Select subscription for ${sub.user_email}`}
                  />
                </td>
                <td className="py-2 pr-3">
                  <Link href={`/admin/subscriptions/${sub.id}/edit`} className="font-medium hover:underline">
                    {sub.user_email}
                  </Link>
                </td>
                <td className="py-2 pr-3">{sub.plan}</td>
                <td className="py-2 pr-3">{sub.status}</td>
                <td className="py-2 pr-3 text-xs text-muted">
                  {sub.source}
                  {sub.granted_by_admin_id && <div>comped</div>}
                </td>
                <td className="py-2 pr-3 whitespace-nowrap">{formatMoney(sub.amount, sub.currency)}</td>
                <td className="py-2 pr-3 text-xs whitespace-nowrap text-muted">{formatDay(sub.current_period_end)}</td>
                <td className="py-2 pr-3 text-xs whitespace-nowrap text-muted">{formatDay(sub.created_at)}</td>
                <td className="max-w-[200px] truncate py-2 pr-3 text-xs text-muted" title={sub.note ?? ""}>
                  {sub.note ?? "—"}
                </td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/subscriptions/${sub.id}/edit`}
                      className="rounded-md border border-border px-2 py-1 text-xs hover:bg-background"
                    >
                      Edit
                    </Link>
                    {sub.plan === "PREMIUM" && (
                      <Link
                        href={`/admin/candidates?q=${encodeURIComponent(sub.user_email)}`}
                        className="rounded-md border border-border px-2 py-1 text-xs hover:bg-background"
                      >
                        View candidate
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
