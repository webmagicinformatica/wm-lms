import Link from "next/link";

import { ChevronRightIcon, RouteIcon } from "@/components/ui/icons";

/** GET /api/catalog/courses/{slug}/topic-path (SEO-10). */
export type CourseTopicPath = {
  path_title: string;
  path_slug: string;
  course_count: number;
  leader_title: string;
  leader_slug: string;
  is_leader: boolean;
};

/**
 * Course page (SEO-10): where this course sits in its topic. Every course in a
 * topic points beginners to the topic's first course ("New to Microsoft Azure?
 * Start with Azure Foundation"), and the first course says "Start here". Both
 * link the topic's learning path. These links tell search engines which page
 * leads the topic, and help a beginner who landed on an exam course.
 */
export function TopicPathCard({ topic }: { topic: CourseTopicPath }) {
  const pathHref = `/learning-paths/${topic.path_slug}`;
  // "the Microsoft Azure learning path", never "... learning path learning path".
  const pathName = /learning path$/i.test(topic.path_title) ? topic.path_title : `${topic.path_title} learning path`;
  const pathLink = (
    <Link
      href={pathHref}
      className="text-sm font-semibold text-accent hover:underline"
    >
      See the {pathName}
      <ChevronRightIcon className="ml-0.5 inline h-3.5 w-3.5 align-[-2px]" />
    </Link>
  );
  return (
    <section
      aria-label={pathName}
      className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm"
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent"
      >
        <RouteIcon className="h-4 w-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {topic.is_leader ? (
          <p className="text-sm text-foreground">
            <span className="font-semibold">Start here.</span> This is the first course of the learning path.
          </p>
        ) : (
          <p className="text-sm text-foreground">
            New to {topic.path_title}?{" "}
            <Link href={`/courses/${topic.leader_slug}`} className="font-semibold text-accent hover:underline">
              Start with {topic.leader_title}
            </Link>
            , the first course of the path.
          </p>
        )}
        <div className="shrink-0 text-sm">{pathLink}</div>
      </div>
    </section>
  );
}
