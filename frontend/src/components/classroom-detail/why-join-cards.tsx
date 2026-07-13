import { CheckCircleIcon } from "@/components/ui/icons";

export function WhyJoinCards({ highlights }: { highlights: string[] }) {
  if (highlights.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-foreground">Why join this classroom</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {highlights.map((highlight, i) => (
          <div
            key={i}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <CheckCircleIcon className="h-4 w-4" />
            </span>
            <span className="text-sm leading-relaxed text-foreground">{highlight}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
