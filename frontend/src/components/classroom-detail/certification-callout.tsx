import { ToolBadges } from "@/components/ui/tool-badges";
import { ShieldCheckIcon } from "@/components/ui/icons";
import { Tool } from "@/lib/types";

export function CertificationCallout({
  certificateEnabled,
  certs,
}: {
  certificateEnabled: boolean;
  certs: Tool[];
}) {
  if (!certificateEnabled && certs.length === 0) return null;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-accent/30 bg-accent/5 p-6 sm:flex-row sm:items-start">
      {certificateEnabled && (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
          <ShieldCheckIcon className="h-6 w-6" />
        </span>
      )}
      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-foreground">Certification</h2>
        {certificateEnabled && (
          <p className="text-sm leading-relaxed text-foreground">
            Complete every course in this classroom to earn an industry-recognized certificate of
            completion.
          </p>
        )}
        {certs.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Prepares you for</span>
            <ToolBadges tools={certs} />
          </div>
        )}
      </div>
    </section>
  );
}
