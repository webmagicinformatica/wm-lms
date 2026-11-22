"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";

import { DockerSim } from "@/lib/sim/docker-sim";
import { SIM_LABS } from "@/lib/sim/labs";

type Line = { kind: "cmd" | "out" | "ok" | "sys"; text: string };

const PROMPT = "learner@webmagic:~$";

/** Renders `code` spans and keeps line breaks. */
function Rich({ text }: { text: string }) {
  return (
    <span className="whitespace-pre-line">
      {text.split(/(`[^`]+`)/g).map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code
            key={i}
            className="rounded bg-background px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  );
}

function storageKey(slug: string) {
  return `wm-sim-lab:${slug}`;
}

/**
 * A guided, simulated Docker lab: steps on one side, a terminal on the
 * other. Commands run against DockerSim in the browser (no servers); each
 * command is checked against the current step, which then turns green and
 * explains what happened. Progress is kept in this browser (localStorage)
 * by replaying the learner's commands on reload.
 */
export function DockerLab({ labSlug, courseHref }: { labSlug: string; courseHref?: string }) {
  const lab = SIM_LABS[labSlug];
  const simRef = useRef<DockerSim>(new DockerSim());
  const [lines, setLines] = useState<Line[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [historyPos, setHistoryPos] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [hintShown, setHintShown] = useState(false);
  const [justPassed, setJustPassed] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const restoredRef = useRef(false);

  const done = stepIndex >= lab.steps.length;

  const intro: Line[] = [
    {
      kind: "sys",
      text: "Welcome to the WebMagic practice terminal. This is a safe, simulated Docker: nothing you type can break anything.",
    },
    {
      kind: "sys",
      text: 'Follow the steps, type the commands yourself, and press Enter. Type "help" to see every command you can use.',
    },
  ];

  /** Runs one command; returns the new step index. */
  const runCommand = useCallback(
    (command: string, fromStep: number, quiet = false) => {
      const sim = simRef.current;
      const result = sim.exec(command);
      let next = fromStep;
      const passed: string[] = [];
      while (
        next < lab.steps.length &&
        lab.steps[next].check(sim, result.event)
      ) {
        passed.push(lab.steps[next].explain);
        next += 1;
      }
      if (!quiet) {
        setLines((prev) => {
          const base = result.clear
            ? []
            : [...prev, { kind: "cmd" as const, text: command }];
          if (result.output) base.push({ kind: "out", text: result.output });
          for (const p of passed) base.push({ kind: "ok", text: `✓ ${p}` });
          return base;
        });
      }
      return { next, passed, clear: !!result.clear };
    },
    [lab.steps],
  );

  // Restore this browser's earlier progress by replaying its commands.
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    let saved: string[] = [];
    try {
      saved = JSON.parse(localStorage.getItem(storageKey(lab.slug)) ?? "[]");
    } catch {
      saved = [];
    }
    let idx = 0;
    for (const cmd of Array.isArray(saved) ? saved : [])
      idx = runCommand(String(cmd), idx, true).next;
    setStepIndex(idx);
    setHistory(Array.isArray(saved) ? saved.map(String) : []);
    setLines(
      saved.length
        ? [
            ...intro,
            {
              kind: "sys",
              text: `Welcome back: your progress was restored (${idx} of ${lab.steps.length} steps done).`,
            },
          ]
        : intro,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  function save(nextHistory: string[]) {
    try {
      localStorage.setItem(
        storageKey(lab.slug),
        JSON.stringify(nextHistory.slice(-200)),
      );
    } catch {
      // Private mode etc.: progress just isn't kept.
    }
  }

  function submit() {
    const command = input.trim();
    setInput("");
    setHistoryPos(null);
    if (!command) {
      setLines((prev) => [...prev, { kind: "cmd", text: "" }]);
      return;
    }
    const { next, passed } = runCommand(command, stepIndex);
    const nextHistory = [...history, command];
    setHistory(nextHistory);
    save(nextHistory);
    if (next !== stepIndex) {
      setStepIndex(next);
      setHintShown(false);
      setJustPassed(passed[passed.length - 1] ?? null);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const pos =
        historyPos === null ? history.length - 1 : Math.max(0, historyPos - 1);
      setHistoryPos(pos);
      setInput(history[pos]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyPos === null) return;
      const pos = historyPos + 1;
      if (pos >= history.length) {
        setHistoryPos(null);
        setInput("");
      } else {
        setHistoryPos(pos);
        setInput(history[pos]);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    } else if (
      e.key === "c" &&
      e.ctrlKey &&
      !window.getSelection()?.toString()
    ) {
      e.preventDefault();
      setLines((prev) => [...prev, { kind: "cmd", text: `${input}^C` }]);
      setInput("");
    }
  }

  function reset() {
    simRef.current = new DockerSim();
    setStepIndex(0);
    setHistory([]);
    setHintShown(false);
    setJustPassed(null);
    setLines(intro);
    save([]);
    inputRef.current?.focus();
  }

  const progress = Math.round(
    (Math.min(stepIndex, lab.steps.length) / lab.steps.length) * 100,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-foreground">
            {done
              ? "Lab complete"
              : `Step ${stepIndex + 1} of ${lab.steps.length}`}
          </span>
          <button
            type="button"
            onClick={reset}
            className="text-xs font-semibold text-muted hover:text-foreground"
          >
            Start over
          </button>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-surface"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Lab progress"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* Steps */}
        <ol className="flex flex-col gap-2">
          {lab.steps.map((s, i) => {
            const state =
              i < stepIndex ? "done" : i === stepIndex ? "current" : "todo";
            return (
              <li
                key={s.title}
                className={`rounded-[14px] border p-3 text-sm ${
                  state === "current"
                    ? "border-accent bg-surface"
                    : state === "done"
                      ? "border-border bg-background"
                      : "border-border bg-background opacity-60"
                } ${state === "current" ? "" : "hidden lg:block"}`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      state === "done"
                        ? "bg-success text-white"
                        : state === "current"
                          ? "bg-accent text-accent-foreground"
                          : "border border-border text-muted"
                    }`}
                    aria-hidden="true"
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <div className="flex min-w-0 flex-col gap-2">
                    <span
                      className={`font-semibold ${state === "done" ? "text-muted line-through decoration-1" : "text-foreground"}`}
                    >
                      {s.title}
                    </span>
                    {state === "current" && (
                      <>
                        <p className="text-foreground/80">
                          <Rich text={s.instructions} />
                        </p>
                        {hintShown ? (
                          <div className="flex items-center gap-2">
                            <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-lg bg-[#0b1020] px-3 py-2 font-mono text-xs text-[#e2e8f0]">
                              {s.hint}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                setInput(s.hint);
                                inputRef.current?.focus();
                              }}
                              className="shrink-0 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-background"
                            >
                              Paste
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setHintShown(true)}
                            className="self-start text-xs font-semibold text-accent hover:text-accent-hover"
                          >
                            Stuck? Show the command
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Terminal */}
        <div className="flex min-w-0 flex-col gap-3">
          {justPassed && !done && (
            <p
              className="rounded-[12px] border border-success/40 bg-success/10 px-3 py-2 text-sm text-success"
              aria-live="polite"
            >
              ✓ Step done. {justPassed}
            </p>
          )}
          {done && (
            <div
              className="flex flex-col gap-3 rounded-[14px] border border-success/40 bg-success/10 p-4"
              aria-live="polite"
            >
              <p className="text-base font-semibold text-foreground">
                🎉 You ran your first container!
              </p>
              <p className="text-sm text-foreground/80">
                You pulled an image, started a web server, published a port,
                read its logs and cleaned up: the everyday Docker workflow. Keep
                experimenting in the terminal (try{" "}
                <code className="font-mono">
                  docker run -d -p 9090:80 httpd
                </code>
                ) or carry on learning.
              </p>
              <div className="flex flex-wrap gap-3">
                {courseHref && (
                  <Link
                    href={courseHref}
                    className="inline-flex min-h-10 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
                  >
                    Continue with the Docker course
                  </Link>
                )}
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex min-h-10 items-center rounded-[10px] border border-border px-4 text-sm font-semibold hover:bg-background"
                >
                  Practise again
                </button>
              </div>
            </div>
          )}
          <div
            className="flex h-[460px] flex-col overflow-hidden rounded-[14px] border border-[#1e293b] bg-[#0b1020] shadow-lg sm:h-[520px]"
            onClick={() => {
              if (!window.getSelection()?.toString()) inputRef.current?.focus();
            }}
          >
            <div className="flex items-center gap-2 border-b border-[#1e293b] px-4 py-2.5">
              <span
                className="h-3 w-3 rounded-full bg-[#ef4444]"
                aria-hidden="true"
              />
              <span
                className="h-3 w-3 rounded-full bg-[#fbbf24]"
                aria-hidden="true"
              />
              <span
                className="h-3 w-3 rounded-full bg-[#22c55e]"
                aria-hidden="true"
              />
              <span className="ml-2 font-mono text-xs text-[#94a3b8]">
                practice terminal · simulated docker
              </span>
            </div>
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 py-3 font-mono text-[13px] leading-relaxed"
              role="log"
              aria-live="polite"
              aria-label="Terminal output"
            >
              {lines.map((line, i) =>
                line.kind === "cmd" ? (
                  <div
                    key={i}
                    className="whitespace-pre-wrap break-words text-[#e2e8f0]"
                  >
                    <span className="text-[#22c55e]">{PROMPT}</span> {line.text}
                  </div>
                ) : line.kind === "ok" ? (
                  <div
                    key={i}
                    className="my-1 whitespace-pre-wrap break-words text-[#4ade80]"
                  >
                    {line.text}
                  </div>
                ) : line.kind === "sys" ? (
                  <div
                    key={i}
                    className="mb-1 whitespace-pre-wrap break-words text-[#fbbf24]"
                  >
                    {line.text}
                  </div>
                ) : (
                  <pre
                    key={i}
                    className="whitespace-pre-wrap break-words font-mono text-[#cbd5e1]"
                  >
                    {line.text}
                  </pre>
                ),
              )}
              <div className="flex items-center gap-2">
                <label
                  htmlFor="sim-terminal-input"
                  className="shrink-0 text-[#22c55e]"
                >
                  {PROMPT}
                </label>
                <input
                  id="sim-terminal-input"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  aria-label="Type a command"
                  className="min-w-0 flex-1 bg-transparent font-mono text-[16px] text-[#e2e8f0] caret-[#fbbf24] outline-none sm:text-[13px]"
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-muted">
            Tips: ↑/↓ for previous commands · Ctrl+L clears the screen · type{" "}
            <code className="font-mono">help</code> for all commands. This
            terminal is a simulation for practice, so it understands the
            commands taught here.
          </p>
        </div>
      </div>
    </div>
  );
}
