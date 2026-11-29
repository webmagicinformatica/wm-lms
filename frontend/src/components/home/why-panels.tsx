import { CheckCircleIcon, TrophyIcon } from "@/components/ui/icons";

/**
 * "Why learners pick us" -- three points, each with a small illustration of
 * the real thing (a lab terminal, a project architecture, a certificate).
 * Pure markup so it follows the theme and needs no image downloads.
 */

function LabTerminal() {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-slate-950 font-mono text-[11px] leading-relaxed text-slate-300 shadow-sm">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-red-400/70" />
        <span className="h-2 w-2 rounded-full bg-amber-400/70" />
        <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
        <span className="ml-2 text-[10px] text-slate-500">lab-terminal</span>
      </div>
      <div className="flex flex-col gap-0.5 p-3">
        <span><span className="text-emerald-400">$</span> docker build -t web .</span>
        <span className="text-slate-500">Successfully built 3f2a91c</span>
        <span><span className="text-emerald-400">$</span> kubectl apply -f deploy.yaml</span>
        <span className="text-slate-500">deployment.apps/web created</span>
        <span><span className="text-emerald-400">$</span> kubectl get pods</span>
        <span>web-7d9f  <span className="text-emerald-400">Running</span></span>
      </div>
    </div>
  );
}

function ProjectDiagram() {
  const box = "rounded-md border border-border bg-background px-2 py-1.5 text-center text-[10px] font-medium text-foreground";
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <span className={box}>Users</span>
      <span className="h-3 w-px bg-border" />
      <span className={box}>Load balancer</span>
      <span className="h-3 w-px bg-border" />
      <div className="flex gap-2">
        <span className={box}>App · pod 1</span>
        <span className={box}>App · pod 2</span>
      </div>
      <span className="h-3 w-px bg-border" />
      <span className={box}>Database</span>
    </div>
  );
}

function Certificate({ courseTitle }: { courseTitle: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border-2 border-double border-border bg-surface p-5 text-center shadow-sm">
      <TrophyIcon className="h-7 w-7 text-amber-500" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Certificate of completion</span>
      <span className="text-base font-semibold text-foreground">Your Name</span>
      <span className="line-clamp-2 text-[11px] text-muted">{courseTitle}</span>
      <span className="mt-1 flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
        <CheckCircleIcon className="h-3 w-3" /> Verified
      </span>
    </div>
  );
}

const pointsFor = (certificateCourse: string) => [
  {
    title: "Hands-on labs",
    text: "Every course has labs where you run the real commands, not just watch someone else do it.",
    art: <LabTerminal />,
  },
  {
    title: "Real-world projects",
    text: "Build the kind of systems teams run in production, and keep them for your portfolio.",
    art: <ProjectDiagram />,
  },
  {
    title: "A certificate you earn",
    text: "Finish the lessons and quizzes to get a certificate of completion you can share.",
    art: <Certificate courseTitle={certificateCourse} />,
  },
];

/** `certificateCourse`: a real published course's title for the sample
 * certificate (P5-05); a generic label when there is none. */
export function WhyPanels({ certificateCourse }: { certificateCourse?: string | null }) {
  const points = pointsFor(certificateCourse || "Your course");
  return (
    // Phones: a sideways swipe row (like the course row) instead of three
    // full-screen-tall panels stacked.
    <div className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-3 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
      {points.map((p) => (
        <div
          key={p.title}
          className="flex w-[80vw] max-w-sm shrink-0 snap-start flex-col gap-4 rounded-2xl border border-border bg-surface/60 p-5 md:w-auto md:max-w-none"
        >
          <div className="flex h-56 flex-col justify-center">{p.art}</div>
          <div>
            <h3 className="font-semibold text-foreground">{p.title}</h3>
            <p className="mt-1 text-sm text-muted">{p.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
