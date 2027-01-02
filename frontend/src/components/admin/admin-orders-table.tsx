"use client";

import Link from "next/link";
import { Fragment, useState, useTransition } from "react";

import { bulkDeleteOrdersAction, clearOrderNoteAction, undoOrderAction } from "@/app/admin/orders/actions";
import { AdminOrder, OrderStatus } from "@/lib/types";
import type { SortDirection } from "@/lib/admin-list-params";
import { formatMoney } from "@/lib/format-money";
import { DownloadIcon, TrashIcon } from "@/components/ui/icons";
import { SortableHeader } from "@/components/admin/sortable-header";
import {
  BULK_BUTTON_CLASS,
  BULK_DANGER_BUTTON_CLASS,
  BulkActionBar,
  RowCheckbox,
  SelectAllCheckbox,
  TypedConfirmDialog,
  useRowSelection,
} from "@/components/admin/table-selection";

const STATUS_LABELS: Record<OrderStatus, string> = {
  PAID: "Paid",
  CREATED: "Pending",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

// Tinted pill + a text colour that clears 4.5:1 on both themes' surfaces.
const STATUS_STYLES: Record<OrderStatus, string> = {
  PAID: "bg-success/15 text-success",
  CREATED: "bg-warning/15 text-warning",
  FAILED: "bg-danger/15 text-danger",
  CANCELLED: "bg-background text-muted",
};

const METHOD_LABELS: Record<string, string> = { RAZORPAY: "Razorpay", MANUAL: "Manual", FREE: "Free" };

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminOrdersTable({
  orders,
  sort,
  basePath,
  searchParams,
}: {
  orders: AdminOrder[];
  sort: { key: string; dir: SortDirection };
  basePath: string;
  /** Current URL filters (kept by sort links). */
  searchParams: Record<string, string | undefined>;
}) {
  const selection = useRowSelection(orders.map((o) => o.id));
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  // Ids awaiting the typed confirmation: the bulk selection, or one row.
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);

  // A paid course or career path order awaiting "Undo purchase".
  const [cancelId, setCancelId] = useState<string | null>(null);

  function handleConfirmCancel() {
    if (!cancelId) return;
    startTransition(async () => {
      setMessage(await undoOrderAction(cancelId));
      setCancelId(null);
    });
  }

  function handleConfirmDelete() {
    if (!confirmIds) return;
    const ids = confirmIds;
    startTransition(async () => {
      const result = await bulkDeleteOrdersAction(ids);
      setMessage(
        result.failed > 0
          ? `${result.succeeded} deleted, ${result.failed} failed.`
          : `Deleted ${result.succeeded} order${result.succeeded === 1 ? "" : "s"}.`,
      );
      setConfirmIds(null);
      selection.clear();
    });
  }

  const exportSelectedHref = `${basePath}/export?${selection.selectedIds
    .map((id) => `ids=${encodeURIComponent(id)}`)
    .join("&")}`;

  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className={message ? "rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted" : "sr-only"}>
        {message}
      </p>

      <BulkActionBar count={selection.count} onClear={selection.clear}>
        <a href={exportSelectedHref} download className={BULK_BUTTON_CLASS}>
          <DownloadIcon className="h-4 w-4" />
          Export selected
        </a>
        <button
          type="button"
          disabled={isPending}
          onClick={() => setConfirmIds(selection.selectedIds)}
          className={BULK_DANGER_BUTTON_CLASS}
        >
          <TrashIcon className="h-4 w-4" />
          Delete…
        </button>
      </BulkActionBar>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-sm">
            <caption className="sr-only">Orders</caption>
            <thead>
              <tr className="border-b border-border text-xs font-semibold text-muted">
                <th scope="col" className="w-10 py-3 pl-4">
                  <SelectAllCheckbox
                    checked={selection.allSelected}
                    indeterminate={selection.someSelected}
                    onChange={selection.toggleAll}
                  />
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Order
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Item
                </th>
                <SortableHeader
                  label="Amount"
                  sortKey="amount"
                  activeKey={sort.key}
                  activeDir={sort.dir}
                  basePath={basePath}
                  searchParams={searchParams}
                  className="px-4 py-3 font-semibold"
                />
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Method
                </th>
                <SortableHeader
                  label="Date"
                  sortKey="date"
                  activeKey={sort.key}
                  activeDir={sort.dir}
                  basePath={basePath}
                  searchParams={searchParams}
                  className="px-4 py-3 font-semibold"
                />
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const selected = selection.isSelected(order.id);
                return (
                  <Fragment key={order.id}>
                    <tr
                      className={`${order.note ? "" : "border-b border-border last:border-0"} ${selected ? "bg-accent/5" : "hover:bg-background/60"}`}
                    >
                      <td className="py-3 pl-4">
                        <RowCheckbox
                          checked={selected}
                          onChange={() => selection.toggle(order.id)}
                          label={`Select order ${shortId(order.id)}`}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted" title={order.id}>
                        #{shortId(order.id)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs font-semibold"
                          >
                            {initials(order.user_name)}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <Link
                              href={`/admin/users/${order.user_id}`}
                              className="truncate font-medium hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                            >
                              {order.user_name}
                            </Link>
                            <span className="truncate text-xs text-muted">{order.user_email}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span>{order.item_title ?? "—"}</span>
                          <span className="flex flex-wrap gap-1.5 text-xs text-muted">
                            {order.learning_path_id ? "Career path" : order.classroom_id ? "Classroom" : "Course"}
                            {order.cart_checkout_id && (
                              <span
                                className="rounded-full border border-border px-1.5"
                                title={`Cart checkout ${order.cart_checkout_id}`}
                              >
                                Cart #{order.cart_checkout_id.slice(0, 8)}
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold whitespace-nowrap">
                        {formatMoney(order.amount, order.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[order.status]}`}>
                          {STATUS_LABELS[order.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted">{METHOD_LABELS[order.payment_method] ?? order.payment_method}</td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-muted">
                        <div>{formatDate(order.created_at)}</div>
                        {order.paid_at && order.status === "PAID" && (
                          <div title="Paid at">Paid {formatDate(order.paid_at)}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {(order.learning_path_id || order.course_id) && order.status === "PAID" && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => setCancelId(order.id)}
                              aria-label={`Undo purchase ${shortId(order.id)}`}
                              title="After a refund: cancel the order and take its courses back"
                              className="min-h-9 rounded-lg border border-border px-2.5 text-xs font-medium whitespace-nowrap text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
                            >
                              Undo…
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Delete order ${shortId(order.id)}`}
                            disabled={isPending}
                            onClick={() => setConfirmIds([order.id])}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted hover:bg-danger/10 hover:text-danger focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {order.note && (
                      <tr className="border-b border-border last:border-0">
                        <td />
                        <td colSpan={8} className="px-4 pb-4">
                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
                            <span>
                              <strong className="text-warning">Check: </strong>
                              {order.note}
                            </span>
                            <button
                              type="button"
                              disabled={isPending}
                              aria-label={`Mark the note on order ${shortId(order.id)} as done`}
                              onClick={() => startTransition(async () => setMessage(await clearOrderNoteAction(order.id)))}
                              className="min-h-9 rounded-lg border border-border bg-surface px-3 text-xs font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
                            >
                              Done
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <TypedConfirmDialog
        open={confirmIds !== null}
        title={
          confirmIds?.length === 1 ? "Delete this order?" : `Delete ${confirmIds?.length ?? 0} orders?`
        }
        description={
          <p>
            This permanently removes the {confirmIds?.length === 1 ? "order and its" : "orders and their"} payment
            records. Enrollments created by {confirmIds?.length === 1 ? "this order" : "these orders"} stay active.
            This can&apos;t be undone.
          </p>
        }
        confirmLabel={confirmIds?.length === 1 ? "Delete order" : "Delete orders"}
        pending={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmIds(null)}
      />

      <TypedConfirmDialog
        open={cancelId !== null}
        title="Undo this purchase?"
        description={
          <p>
            No money moves here: refund the payment in Razorpay first. The order becomes Cancelled, leaves revenue, and
            the courses it gave are taken back. Courses the learner also bought another way stay, and progress is kept.
            If this payment took money off a career path, that order is undone too when it cost nothing, or gets a note
            when it was partly paid.
          </p>
        }
        confirmLabel="Undo purchase"
        confirmWord="UNDO"
        pendingLabel="Undoing…"
        pending={isPending}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelId(null)}
      />
    </div>
  );
}
