import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { BlogPostCatalogItem } from "@/lib/types";
import { estimateReadTime } from "@/lib/read-time";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Blog",
  description:
    "Tutorials, career advice, and industry insights on Cloud, DevOps, and AI from the WebMagic Informatica team.",
  path: "/blog",
});
import { CategoryBadge } from "@/components/ui/category-badge";
import { ClockIcon, NewspaperIcon, XCircleIcon } from "@/components/ui/icons";
import { findStaticImage } from "@/lib/static-image";

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const posts = await apiFetch<BlogPostCatalogItem[]>(
    category ? `/api/catalog/blog?category=${encodeURIComponent(category)}` : "/api/catalog/blog",
  );
  const heroImage = findStaticImage("blog-hero");
  const activeCategory = posts.find((p) => p.category?.slug === category)?.category ?? null;

  return (
    <main className="flex-1 bg-background">
      <div
        className={`relative overflow-hidden border-b border-border bg-surface ${
          heroImage ? "min-h-[280px] sm:min-h-[360px]" : ""
        }`}
      >
        {heroImage && (
          <div className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImage} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/85 to-surface/30" />
          </div>
        )}
        <div
          className={`relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-12 ${
            heroImage ? "min-h-[280px] justify-end sm:min-h-[360px]" : ""
          }`}
        >
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Blog</h1>
          <p className="max-w-2xl text-muted">
            Articles, tutorials, and updates from the WebMagic Informatica team.
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-10">
        {activeCategory && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">Filtering by:</span>
            <span className="flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 font-medium text-accent">
              {activeCategory.name}
              <Link href="/blog" aria-label="Clear category filter">
                <XCircleIcon className="h-3.5 w-3.5" />
              </Link>
            </span>
          </div>
        )}

        {posts.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 text-accent">
              <NewspaperIcon className="h-6 w-6" />
            </span>
            <h2 className="text-xl font-semibold text-foreground">
              {category ? "No articles in this category yet" : "Coming soon"}
            </h2>
            <p className="max-w-md text-muted">
              {category
                ? "Check back soon, or browse all articles."
                : "We're working on our first posts. Check back soon for cloud, DevOps, and AI content from our instructors."}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-lg"
                >
                  {post.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={post.thumbnail_url} alt="" className="h-40 w-full object-cover" />
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-gradient-to-br from-sky-500 to-indigo-600">
                      <NewspaperIcon className="h-10 w-10 text-white/70" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CategoryBadge category={post.category} />
                    </div>
                    <h2 className="font-semibold text-foreground group-hover:text-accent">
                      {post.title}
                    </h2>
                    {(post.excerpt || post.content) && (
                      <p className="line-clamp-2 text-sm text-muted">
                        {post.excerpt ?? post.content?.replace(/<[^>]+>/g, " ")}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-3 text-xs text-muted">
                      <span>{post.author_name}</span>
                      <span className="flex items-center gap-1">
                        <ClockIcon className="h-3 w-3" />
                        {estimateReadTime(post.content)} min
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
