import { BeakerIcon, CheckCircleIcon, PlayCircleIcon, QuizIcon } from "@/components/ui/icons";

const LESSONS: { title: string; kind: "done" | "current" | "lab" | "quiz" | "todo"; time?: string }[] = [
  { title: "What is the cloud?", kind: "done", time: "6:12" },
  { title: "Regions, zones and pricing", kind: "done", time: "8:40" },
  { title: "Deploy your first container", kind: "current", time: "11:05" },
  { title: "Lab: Ship an app to the cloud", kind: "lab" },
  { title: "Quiz: Cloud basics", kind: "quiz" },
];

/**
 * Illustration for the homepage hero in self-paced mode: a stylised version
 * of the real course player (video, progress, lesson list with a lab and a
 * quiz), instead of the live-class photo. Pure markup, so it stays sharp,
 * follows the light/dark theme and costs no image download.
 */
export function HeroCoursePlayer() {
  return (
    <div aria-hidden className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-accent/10 blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        <div className="flex items-center gap-1.5 border-b border-border px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
          <span className="ml-3 truncate text-xs text-muted">Cloud Fundamentals · Lesson 3 of 12</span>
        </div>

        <div className="grid grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-3 p-4">
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-600">
              <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:14px_14px]" />
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-violet-600 shadow-lg">
                <PlayCircleIcon className="h-8 w-8" />
              </span>
              <div className="absolute inset-x-3 bottom-2.5 flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                  <div className="h-full w-2/5 rounded-full bg-white" />
                </div>
                <span className="text-[10px] font-medium text-white">4:26 / 11:05</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Deploy your first container</p>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-background">
                  <div className="h-full w-1/4 rounded-full bg-emerald-500" />
                </div>
                <span className="text-[10px] text-muted">25% complete</span>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="rounded-md border border-border px-2.5 py-1 text-[10px] text-muted">Previous</span>
              <span className="rounded-md bg-accent px-2.5 py-1 text-[10px] font-semibold text-accent-foreground">Next</span>
            </div>
          </div>

          <ul className="flex flex-col border-l border-border bg-background/40 py-2">
            <li className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">Course content</li>
            {LESSONS.map((lesson) => (
              <li
                key={lesson.title}
                className={`flex items-center gap-2 px-3 py-2 text-[11px] ${
                  lesson.kind === "current" ? "bg-accent/10 font-semibold text-accent" : "text-foreground"
                }`}
              >
                {lesson.kind === "done" ? (
                  <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : lesson.kind === "lab" ? (
                  <BeakerIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                ) : lesson.kind === "quiz" ? (
                  <QuizIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                ) : (
                  <PlayCircleIcon className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                {lesson.time && <span className="shrink-0 text-[10px] text-muted">{lesson.time}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
