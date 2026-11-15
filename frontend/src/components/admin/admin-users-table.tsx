"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { bulkChangeRoleAction, bulkDeleteUsersAction } from "@/app/admin/users/actions";
import { Badge } from "@/components/admin/user-detail-tabs";
import { DownloadIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { AdminUser } from "@/lib/types";
import { formatDate, initials } from "@/components/admin/user-format";

export type UserSortKey = "name" | "email" | "role" | "created_at" | "last_active_at";


/** "Export selected" puts every id in the URL; keep it well under URL limits. */
const MAX_EXPORT_SELECTED = 500;

const ROLE_LABEL: Record<AdminUser["role"], string> = {
  ADMIN: "Admin",
  INSTRUCTOR: "Instructor",
  STUDENT: "Student",
};

export function RoleBadge({ role }: { role: AdminUser["role"] }) {
  return (
    <Badge tone={role === "ADMIN" ? "accent" : role === "INSTRUCTOR" ? "blue" : "neutral"}>{ROLE_LABEL[role]}</Badge>
  );
}

const BUTTON =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50";
const DANGER_BUTTON =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-red-300 px-3 text-sm font-medium text-red-700 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50 dark:border-red-500/40 dark:text-red-400";

function SortHeader({
column,
label,
sort,
order,
href,
}: {
column: UserSortKey;
label: string;
sort: UserSortKey;
order: "asc" | "desc";
href: string;
}) {
  const active = sort === column;
  return (
    <th
      scope="col"
      aria-sort={active ? (order === "asc" ? "ascending" : "descending") : "none"}
      className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-muted"
    >
      <Link
        href={href}
        scroll={false}
        className={`inline-flex items-center gap-1 rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent ${
          active ? "text-foreground" : ""
        }`}
      >
        {label}
        <span aria-hidden="true" className={active ? "" : "opacity-40"}>
          {active ? (order === "asc" ? "↑" : "↓") : "↕"}
        </span>
        {!active && <span className="sr-only">(sort)</span>}
      </Link>
    </th>
  );
}

export function AdminUsersTable({
  users,
  currentUserId,
  openUserId,
  listQuery,
  sort,
  order,
  sortHrefs,
}: {
  users: AdminUser[];
  currentUserId: string;
  openUserId?: string;
  /** Current list query string (filters/sort/page) without `user`. */
  listQuery: string;
  sort: UserSortKey;
  order: "asc" | "desc";
  sortHrefs: Record<UserSortKey, string>;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const toast = useToast();
  const [bulkRole, setBulkRole] = useState<AdminUser["role"] | "">("");

  const selectable = users.filter((u) => u.id !== currentUserId);
  const selectedOnPage = selectable.filter((u) => selected.has(u.id));
  const allSelected = selectable.length > 0 && selectedOnPage.length === selectable.length;
  const someSelected = selectedOnPage.length > 0 && !allSelected;

  function drawerHref(id: string) {
    const params = new URLSearchParams(listQuery);
    params.set("user", id);
    return `/admin/users?${params.toString()}`;
  }

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) selectable.forEach((u) => next.delete(u.id));
      else selectable.forEach((u) => next.add(u.id));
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
      if (result.failed > 0) {
        toast.error(
          `${result.succeeded} deleted, ${result.failed} failed (likely still have related records — enrollments, orders, certificates, authored content, etc.).`,
        );
      } else {
        toast.success(`Deleted ${result.succeeded} user${result.succeeded === 1 ? "" : "s"}.`);
      }
      setSelected(new Set());
    });
  }

  function runChangeRole(ids: string[], role: AdminUser["role"]) {
    startTransition(async () => {
      const result = await bulkChangeRoleAction(ids, role);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        `Changed ${result.updated} user${result.updated === 1 ? "" : "s"} to ${ROLE_LABEL[role]}.` +
          (result.skipped_self ? " Your own account was skipped." : ""),
      );
      setSelected(new Set());
      setBulkRole("");
    });
  }

  // Each id is ~40 chars of query string; past a few hundred the URL hits
  // proxy/browser limits, so cap "export selected" and point at the
  // filtered export instead.
  const exportSelectedHref =
    selected.size > MAX_EXPORT_SELECTED
    ? undefined
    : `/admin/users/export?${Array.from(selected)
        .map((id) => `ids=${encodeURIComponent(id)}`)
        .join("&")}`;

  return (
    <div className="flex flex-col gap-3">
      {selected.size > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-sm"
        >
          <strong className="mr-1 font-semibold">{selected.size} selected</strong>
          <label className="flex items-center gap-1.5">
            <span className="sr-only">New role for selected users</span>
            <select
              value={bulkRole}
              onChange={(e) => setBulkRole(e.target.value as AdminUser["role"] | "")}
              className="min-h-9 rounded-md border border-border bg-surface px-2 text-sm"
            >
              <option value="">Change role…</option>
              <option value="STUDENT">Student</option>
              <option value="INSTRUCTOR">Instructor</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <button
            type="button"
            disabled={isPending || !bulkRole}
            onClick={() => {
              if (!bulkRole) return;
              if (!window.confirm(`Change ${selected.size} user(s) to ${ROLE_LABEL[bulkRole]}?`)) return;
              runChangeRole(Array.from(selected), bulkRole);
            }}
            className={BUTTON}
          >
            Apply
          </button>
          {exportSelectedHref ? (
            <a href={exportSelectedHref} download className={BUTTON}>
              <DownloadIcon className="h-3.5 w-3.5" />
              Export selected
            </a>
          ) : (
            <span className="text-xs text-muted">
              Export selected is limited to {MAX_EXPORT_SELECTED} users; use Export CSV for the filtered list.
            </span>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm(`Delete ${selected.size} user(s)? This cannot be undone.`)) return;
              runDelete(Array.from(selected));
            }}
            className={DANGER_BUTTON}
          >
            Delete…
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto rounded px-2 py-1 text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          >
            Clear selection
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="w-10 py-3 pl-4 pr-1">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={toggleAll}
                    disabled={selectable.length === 0}
                    className="h-4 w-4 rounded border-border accent-accent"
                    aria-label="Select all on this page"
                  />
                </th>
                <SortHeader column="name" label="User" sort={sort} order={order} href={sortHrefs.name} />
                <SortHeader column="role" label="Role" sort={sort} order={order} href={sortHrefs.role} />
                <th scope="col" className="px-3 py-3 text-xs font-semibold text-muted">Plan</th>
                <th scope="col" className="px-3 py-3 text-xs font-semibold text-muted">Courses</th>
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-muted">
                  Orders / spent
                </th>
                <th scope="col" className="px-3 py-3 text-xs font-semibold text-muted">Sign-in</th>
                <SortHeader column="last_active_at" label="Last active" sort={sort} order={order} href={sortHrefs.last_active_at} />
                <SortHeader column="created_at" label="Joined" sort={sort} order={order} href={sortHrefs.created_at} />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isOpen = user.id === openUserId;
                const isSelected = selected.has(user.id);
                const sub = user.active_subscription;
                return (
                  <tr
                    key={user.id}
                    onClick={(e) => {
                      // Whole-row convenience; the name link is the accessible control.
                      if ((e.target as HTMLElement).closest("a, button, input, select, label")) return;
                      router.push(drawerHref(user.id), { scroll: false });
                    }}
                    className={`cursor-pointer border-b border-border last:border-0 hover:bg-background ${
                      isOpen ? "bg-accent/10 shadow-[inset_3px_0_0_var(--accent)]" : isSelected ? "bg-accent/5" : ""
                    }`}
                  >
                    <td className="py-3 pl-4 pr-1">
                      {!isSelf && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(user.id)}
                          className="h-4 w-4 rounded border-border accent-accent"
                          aria-label={`Select ${user.name}`}
                        />
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold"
                        >
                          {initials(user.name)}
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <Link
                            href={drawerHref(user.id)}
                            scroll={false}
                            aria-current={isOpen ? "true" : undefined}
                            className="truncate font-medium hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                          >
                            {user.name}
                            {isSelf && <span className="ml-1 text-xs font-normal text-muted">(you)</span>}
                          </Link>
                          <span className="truncate text-xs text-muted">{user.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        <RoleBadge role={user.role} />
                        {user.community_banned && <Badge tone="red">Banned</Badge>}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {sub ? (
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="capitalize">{sub.plan.toLowerCase()}</span>
                          {sub.status !== "ACTIVE" && (
                            <span title="Checkout started but never paid -- not a real subscription yet">
                              <Badge tone="amber">Unpaid</Badge>
                            </span>
                          )}
                        </span>
                      ) : user.has_premium_access ? (
                        <span className="text-muted">Staff</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {user.enrollments_count}
                      {user.certificates_count > 0 && (
                        <span className="ml-1 text-xs text-muted">· {user.certificates_count} cert.</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                      {user.orders_count} / ₹{user.total_spent}
                    </td>
                    <td className="px-3 py-3 text-muted">{user.auth_provider === "google" ? "Google" : "Password"}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">
                      {user.last_active_at ? formatDate(user.last_active_at) : "Never"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">{formatDate(user.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
