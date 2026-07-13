import { UsersIcon } from "@/components/ui/icons";
import { ClassroomBatchProfileRow } from "@/lib/types";

export function BatchDemographics({ rows }: { rows: ClassroomBatchProfileRow[] }) {
  if (rows.length === 0) return null;
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
        <UsersIcon className="h-5 w-5 text-accent" />
        Who&apos;s learning with us
      </h2>
      <div className="flex flex-col gap-3">
        {rows.map((row, i) => (
          <div key={i} className="flex items-center gap-3 text-sm">
            <span className="w-40 shrink-0 text-muted">{row.label}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.min(100, Math.max(0, row.percentage))}%` }}
              />
            </div>
            <span className="w-10 shrink-0 text-right font-medium text-foreground">
              {row.percentage}%
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
