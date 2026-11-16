"use client";

import { useEffect, useRef } from "react";

const COPY_ICON =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

/** Lesson / lab text as a readable article (the Overview tab): 15px text,
 * comfortable line length, styled headings, and a "Copy" button on every
 * code block. */
export function TextLesson({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const added: HTMLElement[] = [];
    root.querySelectorAll("pre").forEach((pre) => {
      if (pre.parentElement?.dataset.codeWrap) return;
      const wrap = document.createElement("div");
      wrap.dataset.codeWrap = "1";
      wrap.className = "relative";
      pre.replaceWith(wrap);
      wrap.appendChild(pre);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "absolute right-2 top-2 flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-2 py-1 text-xs font-medium text-slate-200 opacity-80 transition hover:opacity-100";
      btn.innerHTML = `${COPY_ICON}<span>Copy</span>`;
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText);
          btn.querySelector("span")!.textContent = "Copied";
          setTimeout(() => (btn.querySelector("span")!.textContent = "Copy"), 1500);
        } catch {
          /* clipboard blocked */
        }
      });
      wrap.appendChild(btn);
      added.push(wrap);
    });
    return () => {
      added.forEach((wrap) => {
        const pre = wrap.querySelector("pre");
        if (pre) wrap.replaceWith(pre);
      });
    };
  }, [html]);

  return (
    <div
      ref={ref}
      className="prose max-w-[72ch] text-[15px] leading-[1.65] text-foreground/85 dark:prose-invert prose-headings:text-foreground prose-strong:text-foreground prose-p:my-3 prose-ul:my-3 prose-li:my-1 [&>*:first-child]:mt-0 prose-headings:tracking-tight prose-a:text-accent prose-pre:bg-slate-950 prose-pre:text-slate-100 prose-img:rounded-lg prose-code:before:content-none prose-code:after:content-none [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-foreground/10 [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-medium"
      // Lesson body content is authored by instructors (trusted, same-org
      // users), not arbitrary end users — no sanitization pipeline exists
      // yet. Revisit if lesson authoring is ever opened up to students.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
