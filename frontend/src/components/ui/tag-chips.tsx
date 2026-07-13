import { Tag } from "@/lib/types";

export function TagChips({
  tags,
  variant = "default",
}: {
  tags: Tag[];
  variant?: "default" | "on-color";
}) {
  if (tags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag.id}
          className={`rounded-full px-2 py-0.5 text-xs ${
            variant === "on-color"
              ? "bg-white/15 text-white"
              : "border border-border bg-background text-muted"
          }`}
        >
          {tag.name}
        </span>
      ))}
    </div>
  );
}
