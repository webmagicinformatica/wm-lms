import { Category } from "@/lib/types";

export function CategorySelect({
  categories,
  defaultValue,
}: {
  categories: Category[];
  defaultValue?: string | null;
}) {
  const topLevel = categories.filter((c) => !c.parent_id);
  const childrenByParent = new Map<string, Category[]>();
  for (const c of categories) {
    if (c.parent_id) {
      childrenByParent.set(c.parent_id, [...(childrenByParent.get(c.parent_id) ?? []), c]);
    }
  }

  return (
    <select
      name="category_id"
      defaultValue={defaultValue ?? ""}
      className="rounded-md border border-border bg-surface px-3 py-2"
    >
      <option value="">No category</option>
      {topLevel.map((parent) => {
        const children = childrenByParent.get(parent.id) ?? [];
        if (children.length === 0) {
          return (
            <option key={parent.id} value={parent.id}>
              {parent.name}
            </option>
          );
        }
        return (
          <optgroup key={parent.id} label={parent.name}>
            <option value={parent.id}>{parent.name} (general)</option>
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </optgroup>
        );
      })}
    </select>
  );
}
