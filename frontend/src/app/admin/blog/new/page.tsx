import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category } from "@/lib/types";
import { createBlogPostAction } from "@/app/admin/blog/actions";
import { BlogMetaForm } from "@/components/admin/blog-meta-form";
import { AdminPage } from "@/components/admin/admin-page";

export default async function NewBlogPostPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;
  const categories = await apiFetch<Category[]>("/api/catalog/categories");

  return (
    <AdminPage
      width="form"
      title="New Blog Post"
      description="Set the title and details first; you can write the body after creating it."
    >
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}
      <BlogMetaForm categories={categories} action={createBlogPostAction} submitLabel="Create" />
    </AdminPage>
  );
}
