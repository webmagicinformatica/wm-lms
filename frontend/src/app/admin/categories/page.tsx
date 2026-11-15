import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category } from "@/lib/types";
import { createCategoryAction, deleteCategoryAction } from "@/app/admin/categories/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { AdminPageTabs, REFERENCE_DATA_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;
  const categories = await apiFetch<Category[]>("/api/admin/categories");

  const topLevel = categories.filter((c) => !c.parent_id);
  const childrenByParent = new Map<string, Category[]>();
  for (const c of categories) {
    if (c.parent_id) {
      childrenByParent.set(c.parent_id, [...(childrenByParent.get(c.parent_id) ?? []), c]);
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={REFERENCE_DATA_TABS} />
      <h1 className="text-xl font-semibold">Categories</h1>
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <form
        action={createCategoryAction}
        className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-4"
      >
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Name
          <input
            name="name"
            required
            placeholder="e.g. Web Development"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Parent category (optional)
          <select
            name="parent_id"
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            <option value="">None (top-level)</option>
            {topLevel.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Add
        </SubmitButton>
      </form>

      {topLevel.length === 0 ? (
        <p className="text-sm text-muted">No categories yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {topLevel.map((category) => (
            <li key={category.id} className="rounded-md border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">{category.name}</span>
                <form action={deleteCategoryAction.bind(null, category.id)}>
                  <ConfirmSubmitButton
                    className="text-xs text-danger"
                    title={`Delete "${category.name}"?`}
                    message="This cannot be undone."
                  >
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </div>
              {(childrenByParent.get(category.id) ?? []).length > 0 && (
                <ul className="mt-2 flex flex-col gap-1 pl-4">
                  {childrenByParent.get(category.id)!.map((child) => (
                    <li
                      key={child.id}
                      className="flex items-center justify-between rounded-md px-2 py-1 text-sm"
                    >
                      <span className="text-muted">{child.name}</span>
                      <form action={deleteCategoryAction.bind(null, child.id)}>
                        <ConfirmSubmitButton
                          className="text-xs text-danger"
                          title={`Delete "${child.name}"?`}
                          message="This cannot be undone."
                        >
                          Delete
                        </ConfirmSubmitButton>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
