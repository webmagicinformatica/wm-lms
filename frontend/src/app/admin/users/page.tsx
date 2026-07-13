import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AdminUserListResponse } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { AdminUsersTable } from "@/components/admin/admin-users-table";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const ROLES = ["ADMIN", "INSTRUCTOR", "STUDENT"] as const;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; page?: string; page_size?: string }>;
}) {
  const session = await requireRole("ADMIN");
  const { q, role, page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (role) query.set("role", role);
  query.set("page", String(page));
  query.set("page_size", String(pageSize));

  const { items: users, total, summary } = await apiFetch<AdminUserListResponse>(
    `/api/admin/users?${query.toString()}`,
  );

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Users</h1>
        <Link
          href="/admin/users/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New User
        </Link>
      </div>

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total users" value={String(summary.total_users)} />
        <StatTile label="Premium / active subs" value={String(summary.premium_count)} />
        <StatTile label="Signed up via Google" value={String(summary.google_count)} />
        <StatTile label="Total revenue (all users)" value={`₹${Number(summary.total_revenue).toFixed(2)}`} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Search
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Name, email, or phone"
              className="w-64 rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Role
            <select
              name="role"
              defaultValue={role ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">All</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            Filter
          </button>
        </form>
        <PageSizeSelect pageSize={pageSize} basePath="/admin/users" searchParams={{ q, role }} />
      </div>

      {users.length === 0 ? (
        <p className="text-sm text-muted">No users match these filters.</p>
      ) : (
        <>
          <AdminUsersTable users={users} currentUserId={session.userId} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath="/admin/users"
            searchParams={{ q, role, page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
