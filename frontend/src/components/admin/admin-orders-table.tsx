"use client";

import { useState, useTransition } from "react";

import { bulkDeleteOrdersAction, deleteOrderAction } from "@/app/admin/orders/actions";
import { Order } from "@/lib/types";
import { TrashIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";

export function AdminOrdersTable({ orders }: { orders: Order[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const allSelected = orders.length > 0 && orders.every((o) => selected.has(o.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        orders.forEach((o) => next.delete(o.id));
      } else {
        orders.forEach((o) => next.add(o.id));
      }
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleDeleteOne(order: Order) {
    if (!window.confirm("Delete this order? This cannot be undone.")) return;
    setMessage(null);
    setPendingId(order.id);
    startTransition(async () => {
      try {
        await deleteOrderAction(order.id);
      } catch {
        setMessage("Failed to delete order.");
      } finally {
        setPendingId(null);
      }
    });
  }

  function handleBulkDelete() {
    if (!window.confirm(`Delete ${selected.size} order(s)? This cannot be undone.`)) return;
    const ids = Array.from(selected);
    startTransition(async () => {
      const result = await bulkDeleteOrdersAction(ids);
      setMessage(
        result.failed > 0
          ? `${result.succeeded} deleted, ${result.failed} failed.`
          : `Deleted ${result.succeeded} order${result.succeeded === 1 ? "" : "s"}.`,
      );
      setSelected(new Set());
    });
  }

  if (orders.length === 0) {
    return <p className="text-sm text-muted">No orders yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {message && (
        <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">{message}</div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <button
            type="button"
            disabled={isPending}
            onClick={handleBulkDelete}
            className="rounded-md border border-red-300 px-2.5 py-1 text-red-600 hover:bg-red-500/10 disabled:opacity-50"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto text-muted hover:text-foreground"
          >
            Clear selection
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="w-8 py-2 pl-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-border"
                  aria-label="Select all"
                />
              </th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Amount</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Method</th>
              <th className="py-2 pr-3">Cart</th>
              <th className="py-2 pr-3">Created</th>
              <th className="py-2 pr-3">Paid</th>
              <th className="py-2 pr-3" />
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-border last:border-0 hover:bg-surface">
                <td className="py-2 pl-3">
                  <input
                    type="checkbox"
                    checked={selected.has(order.id)}
                    onChange={() => toggleOne(order.id)}
                    className="h-4 w-4 rounded border-border"
                    aria-label={`Select order ${order.id}`}
                  />
                </td>
                <td className="py-2 pr-3 text-xs text-muted">{order.classroom_id ? "Classroom" : "Course"}</td>
                <td className="py-2 pr-3">
                  {formatMoney(order.amount, order.currency)}
                </td>
                <td className="py-2 pr-3">{order.status}</td>
                <td className="py-2 pr-3">{order.payment_method}</td>
                <td className="py-2 pr-3 text-xs text-muted">
                  {order.cart_checkout_id ? (
                    <span
                      className="rounded-full bg-accent/10 px-2 py-0.5 text-accent"
                      title={order.cart_checkout_id}
                    >
                      Cart #{order.cart_checkout_id.slice(0, 8)}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2 pr-3 text-xs text-muted">{new Date(order.created_at).toLocaleString()}</td>
                <td className="py-2 pr-3 text-xs text-muted">
                  {order.paid_at ? new Date(order.paid_at).toLocaleString() : "—"}
                </td>
                <td className="py-2 pr-3">
                  <button
                    type="button"
                    aria-label="Delete order"
                    disabled={isPending && pendingId === order.id}
                    onClick={() => handleDeleteOne(order)}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50"
                  >
                    <TrashIcon />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
