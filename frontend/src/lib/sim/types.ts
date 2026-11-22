/** Shared shape of every in-browser practice lab (lib/sim/labs). */

export type LabStep<Ctx, Ev> = {
  title: string;
  /** What to do and why. Plain text; `code` spans and line breaks allowed. */
  instructions: string;
  /** What to type to complete the step (behind "Show me"). */
  hint: string;
  /** Passes when the learner has done the step. */
  check: (ctx: Ctx, event: Ev) => boolean;
  /** One line on what just happened, shown when the step passes. */
  explain: string;
};

type LabBase = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  level: string;
  /** Shown when every step is done. */
  doneTitle: string;
  doneBody: string;
};

export type DockerLabDef = LabBase & {
  kind: "docker";
  /** Commands run silently before the learner starts (e.g. start broken
   * containers to debug). */
  setup?: string[];
  /** Extra line shown in the terminal's welcome message. */
  intro?: string;
  steps: LabStep<
    import("@/lib/sim/docker-sim").DockerSim,
    import("@/lib/sim/docker-sim").SimEvent
  >[];
};

export type SimLabDef = DockerLabDef;
