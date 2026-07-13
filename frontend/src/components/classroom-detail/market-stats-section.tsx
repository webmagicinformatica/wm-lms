import { BriefcaseIcon } from "@/components/ui/icons";
import { ClassroomStat } from "@/lib/types";

export function MarketStatsSection({ stats }: { stats: ClassroomStat[] }) {
  if (stats.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
        <BriefcaseIcon className="h-5 w-5 text-accent" />
        Career opportunity
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-5 shadow-sm"
          >
            <span className="text-3xl font-bold tracking-tight text-accent">{stat.value}</span>
            <span className="text-sm font-medium text-foreground">{stat.label}</span>
            {stat.description && <span className="text-xs text-muted">{stat.description}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
