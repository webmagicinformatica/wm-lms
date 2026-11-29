import { SearchIcon, SparkleIcon } from "@/components/ui/icons";

export function greeting(timeZone: string) {
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone }));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Plan state shown beside the greeting. */
export type PlanBadge = { kind: "premium"; detail: string | null } | { kind: "free" } | null;

/** Greeting, one-line status and catalog search (md+; the site header has
 * search on phones). No hub tabs on the dashboard. */
export function DashboardHeader({
  firstName,
  timeZone,
  subtitle,
  plan,
}: {
  firstName: string;
  timeZone: string;
  subtitle: string;
  plan: PlanBadge;
}) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
            {greeting(timeZone)}, {firstName}
          </h1>
          {plan?.kind === "premium" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-foreground">
              <SparkleIcon className="h-3.5 w-3.5 text-accent" />
              Premium{plan.detail ? <span className="font-normal text-muted"> · {plan.detail}</span> : null}
            </span>
          )}
          {plan?.kind === "free" && (
            <span className="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
              Free plan
            </span>
          )}
        </div>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      <form action="/courses" role="search" className="hidden md:block md:w-80">
        <label
          className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 shadow-sm shadow-black/[0.03] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground dark:shadow-none"
        >
          <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
          <span className="sr-only">Search the course catalog</span>
          <input
            type="search"
            name="q"
            placeholder="Search courses"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </label>
      </form>
    </header>
  );
}
