"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { bulkDeleteUsersAction } from "@/app/admin/users/actions";
import { AdminUser } from "@/lib/types";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AdminUsersTable({
  users,
  currentUserId,
}: {
  users: AdminUser[];
  currentUserId: string;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const deletable = users.filter((u) => u.id !== currentUserId);
  const allSelected = deletable.length > 0 && deletable.every((u) => selected.has(u.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        deletable.forEach((u) => next.delete(u.id));
      } else {
        deletable.forEach((u) => next.add(u.id));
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

  function runDelete(ids: string[]) {
    startTransition(async () => {
      const result = await bulkDeleteUsersAction(ids);
      setMessage(
        result.failed > 0
          ? `${result.succeeded} deleted, ${result.failed} failed (likely still have related records — enrollments, orders, certificates, authored content, etc.).`
          : `Deleted ${result.succeeded} user${result.succeeded === 1 ? "" : "s"}.`,
      );
      setSelected(new Set());
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {message && (
        <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">{message}</div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm(`Delete ${selected.size} user(s)? This cannot be undone.`)) return;
              runDelete(Array.from(selected));
            }}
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

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="w-8 py-2 pl-1">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-border"
                  aria-label="Select all"
                />
              </th>
              <th className="py-2 pr-3">User</th>
              <th className="py-2 pr-3">Role</th>
              <th className="py-2 pr-3">Contact</th>
              <th className="py-2 pr-3">Auth</th>
              <th className="py-2 pr-3">Joined</th>
              <th className="py-2 pr-3">Enrollments</th>
              <th className="py-2 pr-3">Certificates</th>
              <th className="py-2 pr-3">Orders / Spent</th>
              <th className="py-2 pr-3">Subscription</th>
              <th className="py-2 pr-3">Profile</th>
              <th className="py-2 pr-3" />
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <tr key={user.id} className="border-b border-border align-top hover:bg-surface">
                  <td className="py-2 pl-1">
                    {!isSelf && (
                      <input
                        type="checkbox"
                        checked={selected.has(user.id)}
                        onChange={() => toggleOne(user.id)}
                        className="h-4 w-4 rounded border-border"
                        aria-label={`Select ${user.name}`}
                      />
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    <Link href={`/admin/users/${user.id}`} className="font-medium text-accent hover:underline">
                      {user.name}
                      {isSelf && <span className="ml-1 text-xs text-muted">(you)</span>}
                    </Link>
                    <div className="text-xs text-muted">{user.email}</div>
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        user.role === "ADMIN"
                          ? "bg-purple-100 text-purple-800"
                          : user.role === "INSTRUCTOR"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-background text-muted"
                      }`}
                    >
                      {user.role}
                    </span>
                    {user.has_premium_access && (
                      <div className="mt-1">
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">
                          Premium
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-xs">{user.phone_number ?? "—"}</td>
                  <td className="py-2 pr-3 text-xs capitalize">{user.auth_provider}</td>
                  <td className="py-2 pr-3 text-xs">{formatDate(user.created_at)}</td>
                  <td className="py-2 pr-3">{user.enrollments_count}</td>
                  <td className="py-2 pr-3">{user.certificates_count}</td>
                  <td className="py-2 pr-3">
                    {user.orders_count} / ₹{user.total_spent}
                  </td>
                  <td className="py-2 pr-3 text-xs">
                    {user.active_subscription ? (
                      <>
                        <div className="flex items-center gap-1.5">
                          <span>{user.active_subscription.plan}</span>
                          {user.active_subscription.status === "ACTIVE" ? (
                            <span className="rounded-full bg-green-100 px-1.5 py-0.5 text-green-800">
                              Active
                            </span>
                          ) : (
                            <span
                              className="rounded-full bg-amber-100 px-1.5 py-0.5 text-amber-800"
                              title="Checkout started but never paid -- not a real subscription yet"
                            >
                              Unpaid
                            </span>
                          )}
                        </div>
                        <div className="text-muted">
                          {user.active_subscription.source}
                          {user.active_subscription.current_period_end &&
                            ` · until ${formatDate(user.active_subscription.current_period_end)}`}
                        </div>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-xs">
                    {user.student_profile ? (
                      <div className="flex flex-col gap-1">
                        <span>{user.student_profile.headline ?? "No headline"}</span>
                        <div className="flex gap-2">
                          {user.student_profile.resume_url && (
                            <a
                              href={user.student_profile.resume_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-accent hover:underline"
                            >
                              CV
                            </a>
                          )}
                          {user.student_profile.linkedin_url && (
                            <a
                              href={user.student_profile.linkedin_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-accent hover:underline"
                            >
                              LinkedIn
                            </a>
                          )}
                          {user.student_profile.portfolio_url && (
                            <a
                              href={user.student_profile.portfolio_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-accent hover:underline"
                            >
                              Portfolio
                            </a>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    {!isSelf && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          if (!window.confirm(`Delete ${user.name} (${user.email})? This cannot be undone.`))
                            return;
                          runDelete([user.id]);
                        }}
                        className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
