/** Plain-data list of practice labs for pickers (no check functions), so
 * server components can show it without pulling in the simulators. Keep in
 * sync with ./index.ts. */
export const SIM_LAB_OPTIONS: { value: string; label: string }[] = [
  { value: "docker-first-container", label: "Docker terminal: Warm-up: Your first container" },
  { value: "docker-debug-containers", label: "Docker terminal: Warm-up: Debug three broken containers" },
  { value: "docker-lifecycle-inspect", label: "Docker terminal: Warm-up: The container lifecycle, inside and out" },
  { value: "docker-networks-by-name", label: "Docker terminal: Warm-up: Containers that find each other by name" },
  { value: "docker-volumes-persist", label: "Docker terminal: Warm-up: Keep your data with volumes" },
  { value: "docker-compose-basics", label: "Docker terminal: Warm-up: The ShopKart stack with Docker Compose" },
];
