import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category } from "@/lib/types";
import { createBlogPostAction } from "@/app/admin/blog/actions";
import { BlogMetaForm } from "@/components/admin/blog-meta-form";

export default async function NewBlogPostPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;
  const categories = await apiFetch<Category[]>("/api/catalog/categories");

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-8">
      <h1 className="text-xl font-semibold">New Blog Post</h1>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      <BlogMetaForm categories={categories} action={createBlogPostAction} submitLabel="Create" />
    </main>
  );
}
