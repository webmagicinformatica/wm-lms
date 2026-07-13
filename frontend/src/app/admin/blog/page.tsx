import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { BlogPost } from "@/lib/types";
import { LiveLink } from "@/components/admin/live-link";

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

      {posts.length === 0 ? (
        <p className="text-sm text-muted">No blog posts yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => (
            <li
              key={post.id}
              className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4 hover:border-accent"
            >
              <Link href={`/admin/blog/${post.id}/edit`} className="flex flex-col gap-1">
                <span className="font-medium">{post.title}</span>
                <span className="flex items-center gap-3 text-xs text-muted">
                  <span>by {post.author_name}</span>
                  <span>{post.status}</span>
                </span>
              </Link>
              {post.status === "PUBLISHED" && <LiveLink href={`/blog/${post.slug}`} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
