"use client";

import { useEffect, useRef, useState } from "react";

import { LabShell, loadSaved, saveInputs } from "@/components/sim/lab-shell";
import { DockerSim } from "@/lib/sim/docker-sim";
import type { DockerLabDef } from "@/lib/sim/types";

type Line = { kind: "cmd" | "out" | "ok" | "sys"; text: string; prompt?: string };

function prompt(cwd: string) {
  const home = "/home/learner";
  const short = cwd === home ? "~" : cwd.startsWith(`${home}/`) ? `~${cwd.slice(home.length)}` : cwd;
  return `learner@webmagic:${short}$`;
}

/** A new simulator with the lab's setup (e.g. broken containers) already done. */
function freshSim(lab: DockerLabDef) {
  const sim = new DockerSim({ files: lab.files, cwd: lab.cwd, images: lab.images, compose: lab.compose });
  for (const cmd of lab.setup ?? []) sim.exec(cmd);
  return sim;
}

const INTRO: Line[] = [
  {
    kind: "sys",
    text: "Welcome to the WebMagic practice terminal. This is a safe, simulated Docker: nothing you type can break anything.",
  },
  {
    kind: "sys",
    text: 'Follow the steps, type the commands yourself, and press Enter. Type "help" to see every command you can use.',
  },
];

/**
 * Simulated Docker lab: steps (LabShell) + a terminal. Commands run against
 * DockerSim in the browser; each is checked against the current step.
 * Progress is kept in this browser by replaying the learner's commands.
 */
export function DockerLab({
  lab,
  courseHref,
  courseLabel,
}: {
  lab: DockerLabDef;
  courseHref?: string;
  courseLabel?: string;
}) {
  const simRef = useRef<DockerSim | null>(null);
  if (simRef.current === null) simRef.current = freshSim(lab);
  const intro: Line[] = lab.intro ? [...INTRO, { kind: "sys", text: lab.intro }] : INTRO;
  const [lines, setLines] = useState<Line[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [historyPos, setHistoryPos] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [cwd, setCwd] = useState(lab.cwd ?? "/home/learner");
  const [justPassed, setJustPassed] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const restoredRef = useRef(false);

  function runCommand(command: string, fromStep: number, quiet = false) {
    const sim = simRef.current ?? (simRef.current = freshSim(lab));
    const before = prompt(sim.cwd);
    const result = sim.exec(command);
    let next = fromStep;
    const passed: string[] = [];
    // A line can run several commands (`a && b; c`): check each one.
    for (const event of result.events ?? [result.event]) {
      while (
        next < lab.steps.length &&
        lab.steps[next].check(sim, event)
      ) {
        passed.push(lab.steps[next].explain);
        next += 1;
      }
    }
    if (!quiet) {
      setLines((prev) => {
        const base: Line[] = result.clear
          ? []
          : [...prev, { kind: "cmd", text: command, prompt: before }];
        if (result.output) base.push({ kind: "out", text: result.output });
        for (const p of passed) base.push({ kind: "ok", text: `✓ ${p}` });
        return base;
      });
    }
    return { next, passed };
  }

  // Restore this browser's earlier progress by replaying its commands.
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const saved = loadSaved(lab.slug);
    let idx = 0;
    for (const cmd of saved) idx = runCommand(cmd, idx, true).next;
    setStepIndex(idx);
    setCwd(simRef.current?.cwd ?? lab.cwd ?? "/home/learner");
    setHistory(saved);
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

  function submit() {
    const command = input.trim();
    setInput("");
    setHistoryPos(null);
    if (!command) {
      setLines((prev) => [...prev, { kind: "cmd", text: "" }]);
      return;
    }
    const { next, passed } = runCommand(command, stepIndex);
    setCwd(simRef.current?.cwd ?? cwd);
    const nextHistory = [...history, command];
    setHistory(nextHistory);
    saveInputs(lab.slug, nextHistory);
    if (next !== stepIndex) {
      setStepIndex(next);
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
    simRef.current = freshSim(lab);
    setCwd(lab.cwd ?? "/home/learner");
    setStepIndex(0);
    setHistory([]);
    setJustPassed(null);
    setLines(intro);
    saveInputs(lab.slug, []);
    inputRef.current?.focus();
  }

  return (
    <LabShell
      lab={lab}
      stepIndex={stepIndex}
      justPassed={justPassed}
      onUseHint={(hint) => {
        setInput(hint);
        inputRef.current?.focus();
      }}
      onReset={reset}
      courseHref={courseHref}
      courseLabel={courseLabel}
    >
      <div
        className="flex h-[460px] flex-col overflow-hidden rounded-[14px] border border-[#1e293b] bg-[#0b1020] shadow-lg sm:h-[520px] xl:h-[max(560px,min(calc(100dvh-240px),860px))]"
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
                <span className="text-[#22c55e]">{line.prompt ?? prompt(cwd)}</span> {line.text}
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
                className="overflow-x-auto whitespace-pre font-mono text-[#cbd5e1]"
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
              {prompt(cwd)}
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
        <code className="font-mono">help</code> for all commands. This terminal
        is a simulation for practice, so it understands the commands taught
        here.
      </p>
    </LabShell>
  );
}
