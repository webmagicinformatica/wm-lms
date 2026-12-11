import Link from "next/link";

import { YoutubeIcon } from "@/components/ui/icons";

/** P6-22: the homepage while courses are hidden (Admin → Site Features →
 * "Show courses on the website" off). No catalog, prices or sign-up pitch;
 * existing learners are pointed to their courses. */
export function CoursesPausedHome({ loggedIn, isStudent }: { loggedIn: boolean; isStudent: boolean }) {
  return (
    <main className="relative flex flex-1 items-center overflow-hidden bg-gradient-to-br from-accent/15 via-background to-background">
      <div
        className="pointer-events-none absolute inset-0 text-border opacity-60"
        style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px" }}
      />
      <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-20 text-center sm:py-28">
        <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
          WebMagic Informatica
        </span>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          New courses are on the way
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
          We&apos;re preparing our next Cloud, DevOps and AI courses.{" "}
          {loggedIn ? "Your courses are waiting for you." : "Already learning with us? Log in to continue your courses."}
        </p>
        <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          {loggedIn ? (
            <Link
              href={isStudent ? "/student" : "/"}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-6 text-base font-semibold text-accent-foreground hover:bg-accent-hover sm:w-auto"
            >
              Go to My Learning
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-6 text-base font-semibold text-accent-foreground hover:bg-accent-hover sm:w-auto"
            >
              Log in
            </Link>
          )}
          <a
            href="https://www.youtube.com/@dabeerai"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-6 text-base font-semibold text-foreground hover:border-accent sm:w-auto"
          >
            <YoutubeIcon className="h-5 w-5 text-red-600" />
            Free lessons on YouTube
          </a>
        </div>
      </div>
    </main>
  );
}
