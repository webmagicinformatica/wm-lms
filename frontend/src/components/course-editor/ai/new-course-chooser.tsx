"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

import { FileTextIcon, SparkleIcon } from "@/components/ui/icons";

type Choice = "blank" | "ai";

const OPTIONS: { value: Choice; title: string; text: string; Icon: (p: { className?: string }) => React.ReactNode }[] = [
  {
    value: "blank",
    title: "Blank course",
    text: "Start with a title and build the curriculum yourself.",
    Icon: FileTextIcon,
  },
  {
    value: "ai",
    title: "Start with AI",
    text: "Describe the course. The AI drafts an outline you edit, then writes the lessons.",
    Icon: SparkleIcon,
  },
];

/**
 * New course: "Blank course" or "Start with AI" (admin, studio on). Native
 * radios styled as cards, so arrow keys and screen readers work as usual.
 * The choice is mirrored to `?ai=1` so links like "New course with AI" can
 * preselect it and a reload keeps it.
 */
export function NewCourseChooser({
  initial,
  blank,
  ai,
}: {
  initial: Choice;
  blank: React.ReactNode;
  ai: React.ReactNode;
}) {
  const [choice, setChoice] = useState<Choice>(initial);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function pick(next: Choice) {
    setChoice(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "ai") params.set("ai", "1");
    else params.delete("ai");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <fieldset className="min-w-0">
        <legend className="mb-3 text-sm font-medium">How do you want to start?</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {OPTIONS.map(({ value, title, text, Icon }) => (
            <label
              key={value}
              className="group relative flex min-h-20 cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm transition-colors hover:border-accent/60 has-[:checked]:border-accent has-[:checked]:bg-accent/5 has-[:checked]:ring-1 has-[:checked]:ring-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
            >
              <input
                type="radio"
                name="start"
                value={value}
                checked={choice === value}
                onChange={() => pick(value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background text-muted ring-1 ring-inset ring-border group-has-[:checked]:bg-accent/15 group-has-[:checked]:text-foreground group-has-[:checked]:ring-accent/40"
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-0.5 block text-sm text-muted">{text}</span>
              </span>
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-border group-has-[:checked]:border-accent"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-accent opacity-0 group-has-[:checked]:opacity-100" />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="min-w-0">{choice === "ai" ? ai : blank}</div>
    </div>
  );
}
