import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { BlogPost, Category } from "@/lib/types";
import { BlogMetaForm } from "@/components/admin/blog-meta-form";
import { LiveLink } from "@/components/admin/live-link";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import {
  deleteBlogPostAction,
  publishBlogPostAction,
  updateBlogPostAction,
} from "@/app/admin/blog/actions";

export default async function EditBlogPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;

  const [post, categories] = await Promise.all([
    apiFetch<BlogPost>(`/api/admin/blog/${id}`),
    apiFetch<Category[]>("/api/catalog/categories"),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{post.title}</h1>
        {post.status === "PUBLISHED" && <LiveLink href={`/blog/${post.slug}`} />}
      </div>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              post.status === "PUBLISHED"
                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                : "bg-background text-muted"
            }`}
          >
            {post.status}
          </span>
          {post.status === "DRAFT" ? (
            <form action={publishBlogPostAction.bind(null, post.id, "PUBLISHED")}>
              <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
                Publish
              </SubmitButton>
            </form>
          ) : (
            <form action={publishBlogPostAction.bind(null, post.id, "DRAFT")}>
              <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
                Unpublish
              </SubmitButton>
            </form>
          )}
          <form action={deleteBlogPostAction.bind(null, post.id)} className="ml-auto">
            <ConfirmSubmitButton
              className="rounded border border-red-300 px-3 py-1 text-sm text-red-600"
              title={`Delete "${post.title}"?`}
              message="This cannot be undone."
            >
              Delete
            </ConfirmSubmitButton>
          </form>
        </div>

        <BlogMetaForm post={post} categories={categories} action={updateBlogPostAction.bind(null, post.id)} />
      </section>
    </main>
  );
}
