import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CommunityPostAdmin, CommunityScope } from "@/lib/types";
import { AdminCommunityPostsTable } from "@/components/admin/admin-community-posts-table";

const SCOPES: CommunityScope[] = ["GLOBAL", "COURSE", "CLASSROOM", "LESSON"];

export default async function AdminCommunityPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string; author_id?: string; q?: string; removed?: string }>;
}) {
  await requireRole("ADMIN");
  const { scope, author_id, q, removed } = await searchParams;

  const query = new URLSearchParams();
  if (scope) query.set("scope", scope);
  if (author_id) query.set("author_id", author_id);
  if (q) query.set("q", q);
  if (removed) query.set("is_removed", removed);
  query.set("limit", "100");

  const posts = await apiFetch<CommunityPostAdmin[]>(`/api/admin/community/posts?${query.toString()}`);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">All Community Posts</h1>
          <p className="text-sm text-muted">{posts.length} shown</p>
        </div>
        <Link href="/admin/community" className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface">
          Reports queue
        </Link>
      </div>

      <form className="flex flex-wrap gap-3" method="get">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search post text"
          className="min-w-[220px] flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <select
          name="scope"
          defaultValue={scope ?? ""}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All scopes</option>
          {SCOPES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          name="removed"
          defaultValue={removed ?? ""}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">Removed + active</option>
          <option value="true">Removed only</option>
          <option value="false">Active only</option>
        </select>
        {author_id && <input type="hidden" name="author_id" value={author_id} />}
        <button type="submit" className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface">
          Filter
        </button>
      </form>

      {author_id && (
        <div className="flex items-center gap-2 text-sm text-muted">
          Filtered to one author
          <Link href="/admin/community/posts" className="text-accent hover:underline">
            Clear
          </Link>
        </div>
      )}

      {posts.length === 0 ? (
        <p className="text-sm text-muted">No posts match these filters.</p>
      ) : (
        <AdminCommunityPostsTable posts={posts} />
      )}
    </main>
  );
}
