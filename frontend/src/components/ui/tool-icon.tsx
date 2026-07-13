import { Tool } from "@/lib/types";

/** Single icon avatar for a Tool/Cert -- falls back to an initial-letter
 * circle when icon_url hasn't been resolved yet (see admin Tools page). */
export function ToolAvatar({ tool, size = 24 }: { tool: Tool; size?: number }) {
  const initial = tool.name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      title={tool.name}
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface"
      style={{ width: size, height: size }}
    >
      {tool.icon_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={tool.icon_url} alt={tool.name} className="h-full w-full object-contain p-0.5" />
      ) : (
        <span className="text-[10px] font-semibold text-muted">{initial}</span>
      )}
    </span>
  );
}
