"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { bulkDeleteBlogPostsAction, bulkSetBlogPostStatusAction } from "@/app/admin/blog/actions";
import { BlogPost, BlogPostStatus } from "@/lib/types";
import { LiveLink } from "@/components/admin/live-link";
import { PencilIcon, SearchIcon } from "@/components/ui/icons";

const STATUS_OPTIONS: BlogPostStatus[] = ["DRAFT", "PUBLISHED"];

export function AdminBlogTable({ posts }: { posts: BlogPost[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | BlogPostStatus>("");
  const [categoryId, setCategoryId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const post of posts) {
      if (post.category) map.set(post.category.id, post.category.name);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [posts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (status && post.status !== status) return false;
      if (categoryId && post.category?.id !== categoryId) return false;
      if (q) {
        const haystack = [post.title, post.author_name, post.category?.name, ...post.tags.map((t) => t.name)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [posts, search, status, categoryId]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((post) => selected.has(post.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filtered.forEach((post) => next.delete(post.id));
      } else {
        filtered.forEach((post) => next.add(post.id));
      }
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function runBulk(action: () => Promise<{ succeeded: number; failed: number }>, verb: string) {
    startTransition(async () => {
      const result = await action();
      setMessage(
        result.failed > 0
          ? `${verb}: ${result.succeeded} succeeded, ${result.failed} failed.`
          : `${verb} ${result.succeeded} post${result.succeeded === 1 ? "" : "s"}.`,
      );
      setSelected(new Set());
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, author, category, tags…"
            className="w-full rounded-md border border-border bg-surface py-2 pl-8 pr-3 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as BlogPostStatus | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">
          {filtered.length} of {posts.length}
        </span>
      </div>

      {message && (
        <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">{message}</div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              runBulk(() => bulkSetBlogPostStatusAction(Array.from(selected), "PUBLISHED"), "Published")
            }
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Publish
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              runBulk(() => bulkSetBlogPostStatusAction(Array.from(selected), "DRAFT"), "Unpublished")
            }
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Unpublish
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm(`Delete ${selected.size} post(s)? This cannot be undone.`)) return;
              runBulk(() => bulkDeleteBlogPostsAction(Array.from(selected)), "Deleted");
            }}
            className="rounded-md border border-red-300 px-2.5 py-1 text-red-600 hover:bg-red-500/10 disabled:opacity-50"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto text-muted hover:text-foreground"
          >
            Clear selection
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-sm text-muted">No blog posts match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="w-8 py-2 pl-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-border"
                    aria-label="Select all"
                  />
                </th>
                <th className="py-2 pr-3">Post</th>
                <th className="py-2 pr-3">Author</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((post) => (
                <tr key={post.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2 pl-3">
                    <input
                      type="checkbox"
                      checked={selected.has(post.id)}
                      onChange={() => toggleOne(post.id)}
                      className="h-4 w-4 rounded border-border"
                      aria-label={`Select ${post.title}`}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Link href={`/admin/blog/${post.id}/edit`} className="flex min-w-0 items-center gap-2">
                      {post.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={post.thumbnail_url} alt="" className="h-8 w-12 shrink-0 rounded object-cover" />
                      ) : (
                        <span className="h-8 w-12 shrink-0 rounded bg-background" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground">{post.title}</span>
                        {post.tags.length > 0 && (
                          <span className="block truncate text-xs text-muted">
                            {post.tags.map((t) => t.name).join(", ")}
                          </span>
                        )}
                      </span>
                    </Link>
                  </td>
                  <td className="py-2 pr-3 text-muted">{post.author_name}</td>
                  <td className="py-2 pr-3 text-muted">{post.category?.name ?? "—"}</td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        post.status === "PUBLISHED"
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/blog/${post.id}/edit`}
                        aria-label="Edit post"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
                      >
                        <PencilIcon />
                      </Link>
                      {post.status === "PUBLISHED" && <LiveLink href={`/blog/${post.slug}`} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
