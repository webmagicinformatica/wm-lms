import { BookOpenIcon, UserIcon, ShieldCheckIcon } from "@/components/ui/icons";

export function CourseOverviewSection({
  description,
  whoThisIsFor,
  prerequisites,
}: {
  description: string | null;
  whoThisIsFor: string[];
  prerequisites: string[];
}) {
  if (!description && whoThisIsFor.length === 0 && prerequisites.length === 0) return null;

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
        <BookOpenIcon className="h-5 w-5 text-accent" />
        Course overview
      </h2>
      {description && (
        <div
          className="prose max-w-none text-sm leading-relaxed text-foreground dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      )}
      <div className="grid grid-cols-1 gap-6 border-t border-border pt-5 sm:grid-cols-2">
        {whoThisIsFor.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <UserIcon className="h-4 w-4 text-muted" />
              Who this is for
            </h3>
            <ul className="flex flex-col gap-1.5 text-sm text-muted">
              {whoThisIsFor.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-accent">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        {prerequisites.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <ShieldCheckIcon className="h-4 w-4 text-muted" />
              Prerequisites
            </h3>
            <ul className="flex flex-col gap-1.5 text-sm text-muted">
              {prerequisites.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-accent">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
