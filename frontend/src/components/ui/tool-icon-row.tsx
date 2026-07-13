import { Tool } from "@/lib/types";
import { ToolAvatar } from "@/components/ui/tool-icon";

/** Compact icon-only row for cards (tools + certs merged, space is tight) --
 * caps how many show and folds the rest into a "+N" badge. */
export function ToolIconRow({ tools, max = 5 }: { tools: Tool[]; max?: number }) {
  if (tools.length === 0) return null;
  const shown = tools.slice(0, max);
  const overflow = tools.length - shown.length;
  return (
    <div className="flex items-center gap-1">
      {shown.map((tool) => (
        <ToolAvatar key={tool.id} tool={tool} size={22} />
      ))}
      {overflow > 0 && <span className="text-[10px] font-medium text-muted">+{overflow}</span>}
    </div>
  );
}
