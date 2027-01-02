import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AdminOrderListResponse, OrderSummary } from "@/lib/types";
import { buildQuery, parsePageParams, parseSort } from "@/lib/admin-list-params";
import { formatMoney } from "@/lib/format-money";
import { DownloadIcon } from "@/components/ui/icons";
import { StatTile } from "@/components/admin/stat-tile";
import { RevenueByMonthChart } from "@/components/admin/revenue-by-month-chart";
import { RevenueByCourseChart } from "@/components/admin/revenue-by-course-chart";
import { RevenueByPathChart } from "@/components/admin/revenue-by-path-chart";
import { RevenueByClassroomChart } from "@/components/admin/revenue-by-classroom-chart";
import { AdminOrdersTable } from "@/components/admin/admin-orders-table";
import { AdminOrdersFilters } from "@/components/admin/admin-orders-filters";
import { ORDER_STATUS_FILTERS } from "@/lib/order-filters";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const BASE_PATH = "/admin/orders";
const SORT_KEYS = ["date", "amount"] as const;
const RANGE_DAYS: Record<string, number> = { today: 0, "7d": 6, "30d": 29, "90d": 89 };
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Preset ranges are counted in whole UTC days, ending today (inclusive). */
function resolveDateRange(range?: string, from?: string, to?: string) {
  if (range === "custom") {
    return {
      date_from: from && ISO_DAY.test(from) ? from : undefined,
      date_to: to && ISO_DAY.test(to) ? to : undefined,
    };
  }
  if (range && range in RANGE_DAYS) {
    const start = new Date();
    start.setUTCDate(start.getUTCDate() - RANGE_DAYS[range]);
    return { date_from: isoDay(start), date_to: undefined };
  }
  return { date_from: undefined, date_to: undefined };
}

type OrdersSearchParams = {
  q?: string;
  status?: string;
  range?: string;
  from?: string;
  to?: string;
  sort?: string;
  dir?: string;
  page?: string;
  page_size?: string;
  check?: string;
};

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<OrdersSearchParams> }) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { page, pageSize } = parsePageParams(params);
  const sort = parseSort(params, SORT_KEYS, { key: "date", dir: "desc" });
  const status = ORDER_STATUS_FILTERS.some((f) => f.value && f.value === params.status) ? params.status : undefined;
  const q = params.q?.trim() || undefined;
  const range = params.range || undefined;
  const { date_from, date_to } = resolveDateRange(range, params.from, params.to);

  const onlyChecks = params.check === "1";
  const filterQuery = { q, status, date_from, date_to };
  const [summary, { items: orders, total, needs_check: needsCheck = 0 }] = await Promise.all([
    apiFetch<OrderSummary>("/api/admin/orders/summary"),
    apiFetch<AdminOrderListResponse>(
      `/api/admin/orders${buildQuery({ ...filterQuery, needs_check: onlyChecks ? "true" : undefined, sort: sort.key, dir: sort.dir, page, page_size: pageSize })}`,
    ),
  ]);

  // What the URL carries, so sort links / pagination / filters keep each other.
  const urlState: Record<string, string | undefined> = {
    q,
    status,
    check: onlyChecks ? "1" : undefined,
    range,
    from: range === "custom" ? params.from : undefined,
    to: range === "custom" ? params.to : undefined,
    sort: sort.key === "date" && sort.dir === "desc" ? undefined : sort.key,
    dir: sort.key === "date" && sort.dir === "desc" ? undefined : sort.dir,
    page_size: pageSize === 25 ? undefined : String(pageSize),
  };

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const hasFilters = Boolean(q || status || onlyChecks || date_from || date_to);

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex gap-1.5">
          <li>Revenue</li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            Orders
          </li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold sm:text-[28px]">Orders</h1>
          <p className="text-sm text-muted">
            {total} order{total === 1 ? "" : "s"} {hasFilters ? "match" : "in total"}
            {total > 0 && ` · showing ${from}–${to}`}
          </p>
        </div>
        <a
          href={`${BASE_PATH}/export${buildQuery(filterQuery)}`}
          download
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
        >
          <DownloadIcon className="h-4 w-4" />
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total revenue" value={formatMoney(summary.total_revenue)} />
        <StatTile label="Total paid orders" value={String(summary.total_orders)} />
      </div>

      <section aria-labelledby="orders-heading" className="flex flex-col gap-4">
        {(needsCheck > 0 || onlyChecks) && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
            <span>
              {needsCheck === 0
                ? "No orders need a check."
                : `${needsCheck} order${needsCheck === 1 ? " needs" : "s need"} a check, such as a double payment.`}
            </span>
            <Link
              href={onlyChecks ? BASE_PATH : `${BASE_PATH}?check=1`}
              className="font-semibold text-accent underline hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent"
            >
              {onlyChecks ? "Show all orders" : "Show"}
            </Link>
          </p>
        )}
        <h2 id="orders-heading" className="sr-only">
          All orders
        </h2>
        <AdminOrdersFilters
          key={JSON.stringify(urlState)}
          basePath={BASE_PATH}
          current={{ ...urlState, from: params.from, to: params.to }}
        />

        {orders.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
            {hasFilters ? "No orders match these filters." : "No orders yet."}
          </p>
        ) : (
          <AdminOrdersTable orders={orders} sort={sort} basePath={BASE_PATH} searchParams={urlState} />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={urlState} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath={BASE_PATH}
            searchParams={{ ...urlState, page_size: String(pageSize) }}
          />
        </div>
      </section>

      <section aria-labelledby="revenue-heading" className="flex flex-col gap-4">
        <h2 id="revenue-heading" className="text-lg font-semibold">
          Revenue
        </h2>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="rounded-2xl border border-border bg-surface p-4">
            <h3 className="mb-4 font-semibold">Revenue by month</h3>
            <RevenueByMonthChart data={summary.by_month} />
          </section>

          <section className="rounded-2xl border border-border bg-surface p-4">
            <h3 className="mb-4 font-semibold">Revenue by course</h3>
            <RevenueByCourseChart data={summary.by_course} />
          </section>

          <section className="rounded-2xl border border-border bg-surface p-4">
            <h3 className="mb-4 font-semibold">Revenue by career path</h3>
            <RevenueByPathChart data={summary.by_learning_path ?? []} />
          </section>

          <section className="rounded-2xl border border-border bg-surface p-4">
            <h3 className="mb-4 font-semibold">Revenue by classroom</h3>
            <RevenueByClassroomChart data={summary.by_classroom} />
          </section>
        </div>
      </section>
    </main>
  );
}
