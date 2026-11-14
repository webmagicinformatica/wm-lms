/** Marks a planned course (CourseStatus COMING_SOON) wherever it's listed. */
export function ComingSoonBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400 ${className}`}
    >
      Coming soon
    </span>
  );
}
