import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { BlogPost } from "@/lib/types";
import { AdminBlogTable } from "@/components/admin/admin-blog-table";

export default async function AdminBlogPage() {
  await requireRole("ADMIN");
  const posts = await apiFetch<BlogPost[]>("/api/admin/blog");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Blog Posts</h1>
          <p className="text-sm text-muted">{posts.length} total</p>
        </div>
        <Link
          href="/admin/blog/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Post
        </Link>
      </div>

      {posts.length === 0 ? <p className="text-sm text-muted">No blog posts yet.</p> : <AdminBlogTable posts={posts} />}
    </main>
  );
}
