import { TrophyIcon } from "@/components/ui/icons";
import { ClassroomCareerSupportFeature } from "@/lib/types";

export function CareerSupportCards({ features }: { features: ClassroomCareerSupportFeature[] }) {
  if (features.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
        <TrophyIcon className="h-5 w-5 text-accent" />
        Career support
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {features.map((feature, i) => (
          <div key={i} className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-5 shadow-sm">
            <span className="text-sm font-semibold text-foreground">{feature.title}</span>
            <span className="text-sm leading-relaxed text-muted">{feature.description}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
