import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { BlogPost, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { AdminBlogTable } from "@/components/admin/admin-blog-table";

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page, pageSize } = parsePageParams(await searchParams);
  const { items: posts, total } = await apiFetch<Paginated<BlogPost>>(
    `/api/admin/blog?page=${page}&page_size=${pageSize}`,
  );

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Blog Posts</h1>
          <p className="text-sm text-muted">{total} total</p>
        </div>
        <Link
          href="/admin/blog/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Post
        </Link>
      </div>

      {total === 0 ? (
        <p className="text-sm text-muted">No blog posts yet.</p>
      ) : (
        <AdminBlogTable key={`${page}-${pageSize}`} posts={posts} />
      )}
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/blog" />
    </main>
  );
}
