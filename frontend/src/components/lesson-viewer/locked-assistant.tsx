import { UpgradeNudge } from "@/components/premium/upgrade-nudge";
import { SparkleIcon } from "@/components/ui/icons";

/**
 * Locked "Ask AI 🔒" tab on lesson pages, shown to learners without Premium
 * when the course assistant is switched on (BLUEPRINT Phase 2, 2b). A static
 * sample of what the assistant does for *this* lesson, then the upgrade
 * prompt. No AI call is made, so free learners cost nothing.
 */
export function LockedAssistant({
  courseTitle,
  lessonTitle,
  dailyLimit,
  price,
}: {
  courseTitle: string;
  lessonTitle: string;
  dailyLimit: number;
  /** e.g. "₹499/month" (premiumPrice) */
  price?: string;
}) {
  return (
    <div className="flex flex-col gap-5">
      <figure className="flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-background p-4">
        <figcaption className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <SparkleIcon className="h-4 w-4 text-accent" />
          Example of what the assistant does
        </figcaption>

        <p className="ml-auto max-w-[85%] break-words rounded-2xl rounded-br-sm bg-accent/15 px-4 py-2 text-sm text-foreground">
          <span className="sr-only">You: </span>
          I&apos;m stuck on “{lessonTitle}”. Can you explain it simply, with an example?
        </p>

        <div className="flex max-w-[95%] flex-col gap-2 rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-3 text-sm text-foreground">
          <span className="sr-only">Assistant: </span>
          <p>
            Sure. Here&apos;s “{lessonTitle}” in plain words, using only what {courseTitle} teaches:
          </p>
          <ol className="flex list-decimal flex-col gap-1 pl-5">
            <li>
              <span className="font-medium">The big idea:</span> this lesson tackles one problem. I&apos;ll name it
              first and show why it matters before any detail.
            </li>
            <li>
              <span className="font-medium">A small example:</span> let&apos;s walk through the same steps the lesson
              uses, one at a time, and I&apos;ll say what each step does.
            </li>
            <li>
              <span className="font-medium">Common mistake:</span> most learners slip up at the same step here.
              I&apos;ll point it out and show you how to check your own work.
            </li>
          </ol>
          <p className="text-muted">Want me to quiz you on it next?</p>
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-xs">
            <span className="text-muted">Sources:</span>
            <span className="max-w-full truncate rounded-full border border-border bg-background px-2.5 py-0.5 font-medium text-foreground">
              {lessonTitle}
            </span>
          </div>
        </div>
      </figure>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-foreground">With Premium, the AI assistant:</p>
        <ul className="flex flex-col gap-1.5 text-sm text-foreground">
          <li className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 text-accent">•</span>
            <span>Answers from this course&apos;s own lessons, with links to the lesson it used</span>
          </li>
          <li className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 text-accent">•</span>
            <span>Explains errors you hit in labs, step by step</span>
          </li>
          <li className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 text-accent">•</span>
            <span>Quizzes you before exams</span>
          </li>
          <li className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 text-accent">•</span>
            <span>Ask up to {dailyLimit} questions a day</span>
          </li>
        </ul>
      </div>

      <UpgradeNudge
        title="Unlock the AI assistant for every course"
        text="Get unstuck in seconds, in any course you're taking."
        price={price}
        cta="Unlock with Premium"
        from="lesson-ai"
      />
    </div>
  );
}
