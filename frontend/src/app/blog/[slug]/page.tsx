import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch, apiFetchOrNotFound } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { BlogPostCatalogItem } from "@/lib/types";
import { estimateReadTime } from "@/lib/read-time";
import { extractHeadings } from "@/lib/toc";
import { pageMetadata, blogPostingJsonLd, JsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { TagChips } from "@/components/ui/tag-chips";
import { ChevronRightIcon, ClockIcon, NewspaperIcon } from "@/components/ui/icons";
import { SaveButton } from "@/components/blog/save-button";
import { ShareButtons } from "@/components/blog/share-buttons";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { NewsletterBox } from "@/components/blog/newsletter-box";
import { YoutubeLite } from "@/components/ui/youtube-lite";

function authorInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await apiFetchOrNotFound<BlogPostCatalogItem>(`/api/catalog/blog/${slug}`);
  return pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${slug}`,
    image: post.thumbnail_url,
    type: "article",
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, session] = await Promise.all([
    apiFetchOrNotFound<BlogPostCatalogItem>(`/api/catalog/blog/${slug}`),
    getOptionalSession(),
  ]);
  const related = await apiFetch<BlogPostCatalogItem[]>(`/api/catalog/blog/${slug}/related`);

  const readTime = estimateReadTime(post.content);
  const { items: tocItems, html: contentWithIds } = extractHeadings(post.content ?? "");

  return (
    <main className="flex-1 bg-background">
      <JsonLd data={blogPostingJsonLd(getSiteUrl(), post)} />
      <div className="mx-auto w-full max-w-7xl px-6 py-10">
        <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href="/blog" className="hover:text-foreground">
            Blog
          </Link>
          {post.category && (
            <>
              <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
              <Link href={`/blog?category=${post.category.slug}`} className="hover:text-foreground">
                {post.category.name}
              </Link>
            </>
          )}
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-foreground">{post.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-6">
            {post.category && (
              <Link
                href={`/blog?category=${post.category.slug}`}
                className="w-fit rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent hover:bg-accent/15"
              >
                {post.category.name}
              </Link>
            )}

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {post.title}
            </h1>

            {post.excerpt && <p className="max-w-2xl text-base text-muted">{post.excerpt}</p>}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent">
                  {authorInitials(post.author_name)}
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-medium text-foreground">{post.author_name}</span>
                  <span className="flex items-center gap-1.5 text-xs text-muted">
                    {new Date(post.created_at).toLocaleDateString(undefined, {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                    <span>&middot;</span>
                    <ClockIcon className="h-3 w-3" />
                    {readTime} min read
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ShareButtons path={`/blog/${post.slug}`} title={post.title} />
                <SaveButton slug={post.slug} initialSaved={post.is_saved} isLoggedIn={session !== null} />
              </div>
            </div>

            {post.thumbnail_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.thumbnail_url}
                alt={post.title}
                className="h-80 w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-80 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600">
                <NewspaperIcon className="h-12 w-12 text-white/70" />
              </div>
            )}

            {contentWithIds && (
              <div
                className="prose prose-sm dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none prose-pre:overflow-x-auto max-sm:prose-table:block max-sm:prose-table:max-w-full max-sm:prose-table:overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: contentWithIds }}
              />
            )}

            {post.youtube_url && (
              <section aria-label="Video" className="flex flex-col gap-2.5">
                <h2 className="text-base font-semibold text-foreground">Watch the video</h2>
                <YoutubeLite url={post.youtube_url} title={post.title} />
              </section>
            )}

            <TagChips tags={post.tags} />
          </div>

          <aside className="flex flex-col gap-6">
            <div className="sticky top-20 flex flex-col gap-6">
              <TableOfContents items={tocItems} />

              {related.length > 0 && (
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-foreground">Related Articles</h2>
                  <ul className="flex flex-col gap-4">
                    {related.map((item) => (
                      <li key={item.id}>
                        <Link href={`/blog/${item.slug}`} className="group flex items-start gap-3">
                          {item.thumbnail_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumbnail_url}
                              alt=""
                              className="h-14 w-14 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600">
                              <NewspaperIcon className="h-5 w-5 text-white/70" />
                            </div>
                          )}
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-accent">
                              {item.title}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-muted">
                              {new Date(item.created_at).toLocaleDateString()}
                              <span>&middot;</span>
                              {estimateReadTime(item.content)} min read
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/blog"
                    className="flex items-center gap-1 text-sm font-medium text-accent hover:text-accent-hover"
                  >
                    View all articles
                    <ChevronRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              <NewsletterBox />
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
