import type { Metadata } from "next";
import Link from "next/link";

import { getOptionalSession } from "@/lib/dal";
import { pageMetadata } from "@/lib/seo";
import { CommunitySection } from "@/components/community/community-section";

export const metadata: Metadata = pageMetadata({
  title: "Community",
  description:
    "Join the WebMagic Informatica community to discuss courses, share projects, and connect with fellow learners and instructors.",
  path: "/community",
});

export default async function CommunityPage() {
  const session = await getOptionalSession();

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Community</h1>
          <p className="max-w-2xl text-muted">
            Ask questions, share what you&apos;re building, and connect with other learners across every
            course.
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        {session === null ? (
          <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted">
            <p>Log in to join the Community.</p>
            <Link
              href="/login"
              className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Log in
            </Link>
          </div>
        ) : (
          <CommunitySection scope="GLOBAL" canModerate={session.role === "ADMIN"} title="Recent posts" />
        )}
      </div>
    </main>
  );
}
