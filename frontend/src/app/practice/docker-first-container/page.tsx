import type { Metadata } from "next";
import Link from "next/link";

import { DockerLab } from "@/components/sim/docker-lab";
import { pageMetadata } from "@/lib/seo";
import { dockerFirstContainer as lab } from "@/lib/sim/labs/docker-first-container";

export const metadata: Metadata = {
  ...pageMetadata({
    title: `Practice lab: ${lab.title}`,
    description: lab.summary,
    path: `/practice/${lab.slug}`,
  }),
  // Sample lab: kept out of search results until it's linked from a course.
  robots: { index: false, follow: true },
};

export default function DockerFirstContainerPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-3">
        <nav className="text-xs text-muted" aria-label="Breadcrumb">
          <Link href="/courses" className="hover:text-foreground">
            Courses
          </Link>{" "}
          › Practice lab
        </nav>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-accent/15 px-2.5 py-1 text-accent">
            Hands-on lab
          </span>
          <span className="rounded-full border border-border px-2.5 py-1 text-muted">
            {lab.level}
          </span>
          <span className="rounded-full border border-border px-2.5 py-1 text-muted">
            About {lab.minutes} minutes
          </span>
          <span className="rounded-full border border-border px-2.5 py-1 text-muted">
            No sign-up or setup needed
          </span>
        </div>
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {lab.title}
        </h1>
        <p className="max-w-3xl text-foreground/80">{lab.summary}</p>
      </div>
      <DockerLab labSlug={lab.slug} courseHref="/courses/docker-for-beginners" />
    </main>
  );
}
