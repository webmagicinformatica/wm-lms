import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SavedBlogPost } from "@/lib/types";
import { NewspaperIcon } from "@/components/ui/icons";

export default async function SavedPostsPage() {
  await requireRole("ADMIN", "STUDENT");

  const saved = await apiFetch<SavedBlogPost[]>("/api/blog/saved");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <div>
        <h1 className="text-xl font-semibold">Saved Articles</h1>
        <p className="text-sm text-muted">Blog posts you&apos;ve saved to read later.</p>
      </div>

      {saved.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-surface py-16 text-center">
          <NewspaperIcon className="h-8 w-8 text-muted" />
          <p className="text-sm text-muted">
            No saved articles yet. Open a post and click{" "}
            <span className="font-medium text-foreground">Save</span> to keep it here.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
          {saved.map((post) => (
            <li key={post.blog_post_id}>
              <Link
                href={`/blog/${post.slug}`}
                className="flex items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-background/60"
              >
                {post.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.thumbnail_url} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-sky-500 to-indigo-600">
                    <NewspaperIcon className="h-5 w-5 text-white/70" />
                  </div>
                )}
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="min-w-0 truncate font-medium text-foreground">{post.title}</span>
                  <span className="text-xs text-muted">by {post.author_name}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
