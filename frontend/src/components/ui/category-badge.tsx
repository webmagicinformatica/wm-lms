import { Category } from "@/lib/types";

export function CategoryBadge({
  category,
  variant = "default",
}: {
  category: Category | null;
  variant?: "default" | "on-color";
}) {
  if (!category) return null;
  return (
    <span
      className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${
        variant === "on-color" ? "bg-white/15 text-white" : "bg-background text-muted"
      }`}
    >
      {category.name}
    </span>
  );
}
