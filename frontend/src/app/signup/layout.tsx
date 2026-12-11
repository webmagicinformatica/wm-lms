import type { Metadata } from "next";
import Link from "next/link";

import { pageMetadata } from "@/lib/seo";
import { getSiteFeatures } from "@/lib/site-features";

export const metadata: Metadata = pageMetadata({
  title: "Sign Up",
  description:
    "Create a free WebMagic Informatica account to start learning Cloud, DevOps, and AI with hands-on, expert-led courses.",
  path: "/signup",
});

export default async function SignupLayout({ children }: { children: React.ReactNode }) {
  // P6-23: Admin → Site Features → "Allow new sign-ups". The API refuses too.
  if ((await getSiteFeatures()).signups_enabled) return children;
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-4 py-20">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Sign-ups are closed for now</h1>
        <p className="mt-2 text-sm text-muted">
          We&apos;re not taking new accounts at the moment. If you already have an account, log in to continue
          learning.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-6 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          Log in
        </Link>
      </div>
    </main>
  );
}
