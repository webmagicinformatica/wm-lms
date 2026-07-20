import type { Metadata } from "next";
import Link from "next/link";

import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Job Opportunities — Premium Perk",
  description:
    "Unlock exclusive job opportunities from hiring partners with a WebMagic Informatica Premium subscription.",
  path: "/jobs/locked",
});

export default function JobsLockedPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">Job Opportunities is a Premium perk</h1>
      <p className="text-sm text-muted">
        Browse exclusive job listings and let recruiters discover your profile once you're on the
        Premium plan.
      </p>
      <Link
        href="/pricing"
        className="rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
      >
        View Premium plan
      </Link>
    </main>
  );
}
