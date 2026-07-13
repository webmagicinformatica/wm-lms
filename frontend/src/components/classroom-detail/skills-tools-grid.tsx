import { ToolBadges } from "@/components/ui/tool-badges";
import { SparkleIcon } from "@/components/ui/icons";
import { Tool } from "@/lib/types";

export function SkillsToolsGrid({
  tools,
  skillsCovered,
}: {
  tools: Tool[];
  skillsCovered: string[];
}) {
  if (tools.length === 0 && skillsCovered.length === 0) return null;

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
        <SparkleIcon className="h-5 w-5 text-accent" />
        Skills & tools covered
      </h2>
      {skillsCovered.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className="text-sm font-medium text-foreground">{skillsCovered.length}+ skills covered</span>
          <div className="flex flex-wrap gap-2">
            {skillsCovered.map((skill, i) => (
              <span
                key={i}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}
      {tools.length > 0 && (
        <div className="flex flex-col gap-2.5 border-t border-border pt-5">
          <span className="text-sm font-medium text-foreground">{tools.length}+ tools covered</span>
          <ToolBadges tools={tools} />
        </div>
      )}
    </section>
  );
}
