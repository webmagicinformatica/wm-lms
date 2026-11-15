"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { SearchIcon } from "@/components/ui/icons";
import { ORDER_DATE_RANGES, ORDER_STATUS_FILTERS } from "@/lib/order-filters";

/**
 * Search, status and date-range controls for the admin orders table. Every
 * change navigates to a new URL (page reset to 1) so the server re-fetches
 * the filtered page; sort and rows-per-page are carried along.
 */
export function AdminOrdersFilters({
  basePath,
  current,
}: {
  basePath: string;
  current: {
    q?: string;
    status?: string;
    range?: string;
    from?: string;
    to?: string;
    sort?: string;
    dir?: string;
    page_size?: string;
  };
}) {
  const router = useRouter();
  const [q, setQ] = useState(current.q ?? "");
  const [range, setRange] = useState(current.range ?? "");
  const [from, setFrom] = useState(current.from ?? "");
  const [to, setTo] = useState(current.to ?? "");

  function navigate(overrides: Record<string, string | undefined>) {
    const next: Record<string, string | undefined> = { ...current, q, range, from, to, ...overrides };
    if (next.range !== "custom") {
      next.from = undefined;
      next.to = undefined;
    }
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  const activeStatus = current.status ?? "";

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <form
        role="search"
        className="flex min-h-11 min-w-0 flex-[1_1_320px] items-center gap-2 rounded-lg border border-border bg-surface px-3.5 focus-within:outline-2 focus-within:outline-accent sm:max-w-md"
        onSubmit={(e) => {
          e.preventDefault();
          navigate({});
        }}
      >
        <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search orders"
          placeholder="Search by name, email, order ID or item"
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
        />
        <button type="submit" className="sr-only focus:not-sr-only focus:text-sm focus:font-semibold">
          Search
        </button>
      </form>

      <div role="group" aria-label="Filter by status" className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1">
        {ORDER_STATUS_FILTERS.map((filter) => {
          const active = activeStatus === filter.value;
          return (
            <button
              key={filter.value || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => navigate({ status: filter.value || undefined })}
              className={`min-h-9 shrink-0 rounded-lg px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                active ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm">
        <span className="text-muted">Date</span>
        <select
          value={range}
          onChange={(e) => {
            setRange(e.target.value);
            if (e.target.value !== "custom") navigate({ range: e.target.value || undefined });
          }}
          className="bg-transparent text-foreground focus:outline-none"
        >
          {ORDER_DATE_RANGES.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {range === "custom" && (
        <form
          className="flex flex-wrap items-center gap-2 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ range: "custom" });
          }}
        >
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3">
            <span className="text-muted">From</span>
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              className="bg-transparent text-foreground focus:outline-none"
            />
          </label>
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3">
            <span className="text-muted">To</span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className="bg-transparent text-foreground focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-lg border border-border px-4 font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
          >
            Apply
          </button>
        </form>
      )}
    </div>
  );
}
