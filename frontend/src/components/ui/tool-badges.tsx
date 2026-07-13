import { Tool } from "@/lib/types";
import { ToolAvatar } from "@/components/ui/tool-icon";

/** Icon + name chips for detail pages, e.g. a "Tools you'll learn" or
 * "Prepares you for" section. */
export function ToolBadges({ tools }: { tools: Tool[] }) {
  if (tools.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-4">
      {tools.map((tool) => (
        <div key={tool.id} className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-center">
          <ToolAvatar tool={tool} size={48} />
          <span className="line-clamp-2 text-xs leading-tight text-muted">{tool.name}</span>
        </div>
      ))}
    </div>
  );
}
