export function TextLesson({ html }: { html: string }) {
  return (
    <div
      className="prose dark:prose-invert max-w-none rounded-md border border-border bg-surface p-4 text-sm text-foreground"
      // Lesson body content is authored by instructors (trusted, same-org
      // users), not arbitrary end users — no sanitization pipeline exists
      // yet. Revisit if lesson authoring is ever opened up to students.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
