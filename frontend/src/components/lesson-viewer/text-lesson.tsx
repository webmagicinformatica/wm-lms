"use client";

import { useEffect, useRef } from "react";

const COPY_ICON =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

/** The language label shown on a code block ("```bash" → "Bash"). */
const LANGUAGE_NAMES: Record<string, string> = {
  bash: "Bash", sh: "Shell", shell: "Shell", zsh: "Shell", console: "Terminal", terminal: "Terminal",
  powershell: "PowerShell", pwsh: "PowerShell", ps1: "PowerShell", cmd: "Command Prompt", bat: "Command Prompt",
  text: "Text", txt: "Text", plaintext: "Text", output: "Output",
  json: "JSON", jsonc: "JSON", yaml: "YAML", yml: "YAML", toml: "TOML", ini: "INI", xml: "XML", html: "HTML",
  css: "CSS", js: "JavaScript", javascript: "JavaScript", jsx: "JavaScript", ts: "TypeScript", typescript: "TypeScript",
  tsx: "TypeScript", py: "Python", python: "Python", go: "Go", java: "Java", rust: "Rust", rb: "Ruby", ruby: "Ruby",
  sql: "SQL", hcl: "HCL", terraform: "Terraform", tf: "Terraform", bicep: "Bicep", dockerfile: "Dockerfile",
  docker: "Dockerfile", makefile: "Makefile", make: "Makefile", nginx: "Nginx", promql: "PromQL", kql: "KQL",
  graphql: "GraphQL", rego: "Rego", cue: "CUE", markdown: "Markdown", md: "Markdown", diff: "Diff", csv: "CSV",
  jinja: "Jinja", jinja2: "Jinja", groovy: "Groovy", kotlin: "Kotlin", csharp: "C#", cs: "C#", c: "C", cpp: "C++",
  php: "PHP", r: "R", scala: "Scala", swift: "Swift", properties: "Properties", env: "Env file", http: "HTTP",
};

export function codeLanguage(pre: Element): string {
  const code = pre.querySelector("code");
  const cls = (code?.getAttribute("class") ?? "").match(/(?:^|\s)language-([\w+#-]+)/);
  if (!cls) return "";
  const id = cls[1].toLowerCase();
  return LANGUAGE_NAMES[id] ?? (id.length <= 12 ? id.charAt(0).toUpperCase() + id.slice(1) : "");
}

/** LU-06: every code block gets a header with its language and a Copy button (announced to screen readers). */
export function enhanceCodeBlocks(root: HTMLElement): () => void {
  const added: HTMLElement[] = [];
  root.querySelectorAll("pre").forEach((pre) => {
    if (pre.parentElement?.dataset.codeWrap) return;
    const wrap = document.createElement("div");
    wrap.dataset.codeWrap = "1";
    wrap.className =
      "not-prose my-4 overflow-hidden rounded-[10px] border border-slate-800 bg-slate-950 text-slate-100 print:border-slate-400 print:bg-white print:text-black";
    const head = document.createElement("div");
    head.className =
      "flex min-h-9 items-center justify-between gap-2 border-b border-white/10 bg-white/[0.04] pl-3 pr-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 print:border-slate-300 print:text-slate-600";
    const label = document.createElement("span");
    label.textContent = codeLanguage(pre);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", label.textContent ? `Copy ${label.textContent} code` : "Copy code");
    btn.className =
      "flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium normal-case tracking-normal text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-400 print:hidden";
    btn.innerHTML = `${COPY_ICON}<span>Copy</span>`;
    const live = document.createElement("span");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText((pre.querySelector("code") ?? pre).textContent ?? "");
        btn.querySelector("span")!.textContent = "Copied";
        live.textContent = "Copied to clipboard";
        setTimeout(() => {
          btn.querySelector("span")!.textContent = "Copy";
          live.textContent = "";
        }, 1500);
      } catch {
        live.textContent = "Couldn't copy: select the text and copy it yourself";
      }
    });
    head.append(label, btn, live);
    pre.replaceWith(wrap);
    pre.classList.add("m-0", "overflow-x-auto", "bg-transparent", "px-4", "py-3", "text-[13px]", "leading-relaxed", "print:whitespace-pre-wrap");
    wrap.append(head, pre);
    added.push(wrap);
  });
  return () => {
    added.forEach((wrap) => {
      const pre = wrap.querySelector("pre");
      if (pre) {
        pre.classList.remove("m-0", "overflow-x-auto", "bg-transparent", "px-4", "py-3", "text-[13px]", "leading-relaxed", "print:whitespace-pre-wrap");
        wrap.replaceWith(pre);
      }
    });
  };
}

/** Lesson / lab text as a readable article: 15px text, comfortable line length, styled headings, and a header with
 * the language and a "Copy" button on every code block (LU-06). */
export function TextLesson({ html, className = "" }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    return enhanceCodeBlocks(root);
  }, [html]);

  return (
    <div
      ref={ref}
      className={`prose max-w-[72ch] ${className} text-[15px] leading-[1.65] text-foreground/85 dark:prose-invert prose-headings:text-foreground prose-strong:text-foreground prose-p:my-3 prose-ul:my-3 prose-li:my-1 [&>*:first-child]:mt-0 prose-headings:tracking-tight prose-a:text-accent prose-img:rounded-lg prose-code:before:content-none prose-code:after:content-none [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-foreground/10 [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-medium`}
      // Lesson and lab HTML is cleaned by the backend on every write (an
      // allowlist in app/core/rich_text.py, P10-01): no scripts, event
      // handlers, unsafe links or embeds from untrusted hosts.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
