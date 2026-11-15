import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SavedBlogPost } from "@/lib/types";
import { formatRelativeDate } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { NewspaperIcon } from "@/components/ui/icons";

export default async function SavedPostsPage() {
  await requireRole("ADMIN", "STUDENT");

  const saved = await apiFetch<SavedBlogPost[]>("/api/blog/saved");

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Saved Articles</h1>
        <p className="mt-1 text-sm text-muted">
          Blog posts you&apos;ve saved to read later{saved.length > 0 ? ` · ${saved.length} saved` : ""}.
        </p>
      </div>

      {saved.length === 0 ? (
        <EmptyState icon={<NewspaperIcon />} title="No saved articles yet" action={{ href: "/blog", label: "Browse the blog" }}>
          Open a post and click <span className="font-medium text-foreground">Save</span> to keep it here.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {saved.map((post) => (
            <li key={post.blog_post_id}>
              <Link
                href={`/blog/${post.slug}`}
                className="flex h-full items-start gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              >
                {post.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.thumbnail_url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600"
                  >
                    <NewspaperIcon className="h-6 w-6 text-white/80" />
                  </span>
                )}
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="line-clamp-2 font-semibold leading-snug text-foreground">{post.title}</span>
                  <span className="text-sm text-muted">by {post.author_name}</span>
                  <span className="text-xs text-muted">Saved {formatRelativeDate(post.saved_at).toLowerCase()}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
