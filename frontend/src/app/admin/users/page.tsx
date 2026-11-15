import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch, ApiError } from "@/lib/api-client";
import { AdminUserDetail, AdminUserListResponse } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { AdminUsersTable, UserSortKey } from "@/components/admin/admin-users-table";
import { AdminUserDrawer } from "@/components/admin/admin-user-drawer";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { DownloadIcon, PlusIcon, SearchIcon } from "@/components/ui/icons";

const ROLE_SEGMENTS = [
  { value: "", label: "All" },
  { value: "STUDENT", label: "Students" },
  { value: "INSTRUCTOR", label: "Instructors" },
  { value: "ADMIN", label: "Admins" },
] as const;
const PLANS = [
  { value: "", label: "Any plan" },
  { value: "PREMIUM", label: "Premium" },
  { value: "STANDARD", label: "Standard" },
  { value: "TRIAL", label: "Trial" },
  { value: "NONE", label: "No plan" },
] as const;
const STATUSES = [
  { value: "", label: "Any status" },
  { value: "active", label: "Active (last 30 days)" },
  { value: "inactive", label: "Inactive 30+ days" },
  { value: "banned", label: "Community banned" },
] as const;
const SORT_KEYS: UserSortKey[] = ["name", "email", "role", "created_at", "last_active_at"];
// Text columns read naturally A→Z first; dates newest first.
const DEFAULT_ORDER: Record<UserSortKey, "asc" | "desc"> = {
  name: "asc",
  email: "asc",
  role: "asc",
  created_at: "desc",
  last_active_at: "desc",
};
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;

type Params = {
  q?: string;
  role?: string;
  plan?: string;
  status?: string;
  sort?: string;
  order?: string;
  page?: string;
  page_size?: string;
  user?: string;
  error?: string;
  notice?: string;
};

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

function buildQuery(params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  return query.toString();
}

const FIELD =
  "min-h-10 rounded-md border border-border bg-surface px-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Params> }) {
  const session = await requireRole("ADMIN");
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const role = pick(sp.role, ["ADMIN", "INSTRUCTOR", "STUDENT"] as const);
  const plan = pick(sp.plan, ["PREMIUM", "STANDARD", "TRIAL", "NONE"] as const);
  const status = pick(sp.status, ["active", "inactive", "banned"] as const);
  const sort = pick(sp.sort, SORT_KEYS) ?? "created_at";
  const order = pick(sp.order, ["asc", "desc"] as const) ?? DEFAULT_ORDER[sort];
  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(sp.page_size)) ? Number(sp.page_size) : DEFAULT_PAGE_SIZE;

  // Only non-default sort/order go in the URL, so plain links stay tidy.
  const sortParams = {
    sort: sort === "created_at" ? undefined : sort,
    order: order === DEFAULT_ORDER[sort] ? undefined : order,
  };
  const filterParams = { q, role, plan, status, ...sortParams };
  const pageSizeParam = pageSize === DEFAULT_PAGE_SIZE ? undefined : String(pageSize);
  const listQuery = buildQuery({ ...filterParams, page: page > 1 ? String(page) : undefined, page_size: pageSizeParam });
  const listHref = `/admin/users${listQuery ? `?${listQuery}` : ""}`;

  const apiQuery = buildQuery({ q, role, plan, status, sort, order, page: String(page), page_size: String(pageSize) });
  const openUserId = sp.user;
  const [list, openUser] = await Promise.all([
    apiFetch<AdminUserListResponse>(`/api/admin/users?${apiQuery}`),
    openUserId && /^[0-9a-f-]{36}$/i.test(openUserId)
      ? apiFetch<AdminUserDetail>(`/api/admin/users/${openUserId}`).catch((err) => {
          if (err instanceof ApiError && (err.status === 404 || err.status === 422)) return null;
          throw err;
        })
      : Promise.resolve(null),
  ]);
  const { items: users, total, summary } = list;

  const sortHrefs = Object.fromEntries(
    SORT_KEYS.map((key) => {
      const nextOrder = sort === key ? (order === "asc" ? "desc" : "asc") : DEFAULT_ORDER[key];
      const query = buildQuery({
        q,
        role,
        plan,
        status,
        sort: key === "created_at" ? undefined : key,
        order: nextOrder === DEFAULT_ORDER[key] ? undefined : nextOrder,
        page_size: pageSizeParam,
      });
      // created_at+desc is the default: drop both so the link is the bare list.
      return [key, `/admin/users${query ? `?${query}` : ""}`];
    }),
  ) as Record<UserSortKey, string>;

  const exportHref = `/admin/users/export${(() => {
    const query = buildQuery({ q, role, plan, status, sort, order });
    return query ? `?${query}` : "";
  })()}`;

  const drawerSelfHref = `/admin/users?${buildQuery({
    ...filterParams,
    page: page > 1 ? String(page) : undefined,
    page_size: pageSizeParam,
    user: openUser?.id,
  })}`;

  return (
    <main className="flex flex-1 flex-col gap-5 p-4 sm:p-6 lg:p-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex items-center gap-1.5">
          <li>People</li>
          <li aria-hidden="true">/</li>
          <li>
            <span aria-current="page" className="font-medium text-foreground">
              Users
            </span>
          </li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="mt-0.5 text-sm text-muted">
            {total.toLocaleString("en-IN")} {total === 1 ? "user" : "users"}
            {q || role || plan || status ? " match these filters" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={exportHref}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <DownloadIcon className="h-4 w-4" />
            Export CSV
          </a>
          <Link
            href="/admin/users/new"
            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <PlusIcon className="h-4 w-4" />
            Add user
          </Link>
        </div>
      </div>

      {sp.error && (
        <div role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-800 dark:text-red-300">
          {sp.error}
        </div>
      )}
      {sp.notice && (
        <div role="status" className="rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-sm text-green-800 dark:text-green-300">
          {sp.notice}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total users" value={summary.total_users.toLocaleString("en-IN")} />
        <StatTile label="Premium / active subs" value={summary.premium_count.toLocaleString("en-IN")} />
        <StatTile label="Signed up via Google" value={summary.google_count.toLocaleString("en-IN")} />
        <StatTile label="Total revenue" value={`₹${Number(summary.total_revenue).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`} />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span id="role-filter-label" className="sr-only">
            Role
          </span>
          <ul aria-labelledby="role-filter-label" className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface p-1">
            {ROLE_SEGMENTS.map((segment) => {
              const active = (role ?? "") === segment.value;
              const query = buildQuery({ ...filterParams, role: segment.value || undefined, page_size: pageSizeParam });
              return (
                <li key={segment.label}>
                  <Link
                    href={`/admin/users${query ? `?${query}` : ""}`}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-9 items-center rounded-md px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                      active ? "bg-accent text-accent-foreground" : "text-muted hover:bg-background hover:text-foreground"
                    }`}
                  >
                    {segment.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <form action="/admin/users" className="flex flex-wrap items-end gap-2">
          {role && <input type="hidden" name="role" value={role} />}
          {sortParams.sort && <input type="hidden" name="sort" value={sortParams.sort} />}
          {sortParams.order && <input type="hidden" name="order" value={sortParams.order} />}
          {pageSizeParam && <input type="hidden" name="page_size" value={pageSizeParam} />}
          <label className="relative flex min-w-0 flex-1 basis-60 items-center sm:max-w-sm">
            <span className="sr-only">Search users</span>
            <SearchIcon className="pointer-events-none absolute left-3 h-4 w-4 text-muted" />
            <input
              name="q"
              type="search"
              defaultValue={q ?? ""}
              placeholder="Name, email or phone"
              className={`${FIELD} w-full pl-9`}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            Plan
            <select name="plan" defaultValue={plan ?? ""} className={`${FIELD} text-foreground`}>
              {PLANS.map((p) => (
                <option key={p.label} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            Status
            <select name="status" defaultValue={status ?? ""} className={`${FIELD} text-foreground`}>
              {STATUSES.map((s) => (
                <option key={s.label} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex min-h-10 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Apply
          </button>
          {(q || role || plan || status) && (
            <Link href="/admin/users" className="inline-flex min-h-10 items-center px-2 text-sm text-muted underline underline-offset-2 hover:text-foreground">
              Reset
            </Link>
          )}
          <div className="ml-auto">
            <PageSizeSelect pageSize={pageSize} basePath="/admin/users" searchParams={filterParams} />
          </div>
        </form>
      </div>

      {users.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
          No users match these filters.
        </p>
      ) : (
        <>
          <AdminUsersTable
            users={users}
            currentUserId={session.userId}
            openUserId={openUser?.id}
            listQuery={listQuery}
            sort={sort}
            order={order}
            sortHrefs={sortHrefs}
          />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath="/admin/users"
            searchParams={{ ...filterParams, page_size: pageSizeParam }}
          />
        </>
      )}

      {openUser && (
        <AdminUserDrawer
          key={openUser.id}
          user={openUser}
          isSelf={openUser.id === session.userId}
          closeHref={listHref}
          selfHref={drawerSelfHref}
        />
      )}
    </main>
  );
}
