import { BeakerIcon, TerminalIcon } from "@/components/ui/icons";

/**
 * Two kinds of lab, shown differently everywhere a lab appears:
 * - Practice lab: an in-browser simulation (Lab.simulator set). Nothing to
 *   install, no account needed.
 * - Guided lab: step-by-step instructions done on the real tools, usually
 *   with the learner's own (free) account.
 */
export type LabLike = { simulator?: string | null };

export function isPracticeLab(lab: LabLike) {
  return Boolean(lab.simulator);
}

export function labKindLabel(lab: LabLike) {
  return isPracticeLab(lab) ? "Practice lab" : "Guided lab";
}

/** Terminal icon (amber) for practice labs, flask for guided labs. */
export function LabKindIcon({ lab, className = "h-4 w-4" }: { lab: LabLike; className?: string }) {
  return isPracticeLab(lab) ? (
    <TerminalIcon className={`${className} text-accent`} />
  ) : (
    <BeakerIcon className={className} />
  );
}

/** Small amber "Practice" pill next to a lab's title. */
export function PracticeBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full bg-accent/15 px-1.5 py-px align-middle text-[10px] font-semibold uppercase tracking-wide text-accent ${className}`}
      title="Practice lab: runs in your browser, nothing to install"
    >
      Practice
    </span>
  );
}
