import { BuildingIcon } from "@/components/ui/icons";
import { Tool } from "@/lib/types";

export function HiringCompaniesLogos({ companies }: { companies: Tool[] }) {
  if (companies.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-foreground">Companies hiring our learners</h2>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-6 shadow-sm">
        {companies.map((company) =>
          company.icon_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={company.id}
              src={company.icon_url}
              alt={company.name}
              title={company.name}
              className="h-8 w-auto object-contain grayscale transition-all hover:grayscale-0"
            />
          ) : (
            <span
              key={company.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground"
            >
              <BuildingIcon className="h-4 w-4 text-muted" />
              {company.name}
            </span>
          ),
        )}
      </div>
    </section>
  );
}
