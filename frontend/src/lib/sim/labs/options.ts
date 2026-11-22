/** Plain-data list of practice labs for pickers (no check functions), so
 * server components can show it without pulling in the simulators. Keep in
 * sync with ./index.ts. */
export const SIM_LAB_OPTIONS: { value: string; label: string }[] = [
  {
    value: "docker-first-container",
    label: "Docker terminal: Run your first web server",
  },
  {
    value: "ai-prompt-basics",
    label: "AI chat: Write prompts that get great answers",
  },
];
