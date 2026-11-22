import { dockerDebugContainers } from "@/lib/sim/labs/docker-debug-containers";
import { dockerFirstContainer } from "@/lib/sim/labs/docker-first-container";
import type { SimLabDef } from "@/lib/sim/types";

/** Every in-browser practice lab, by key. A course lab opts in by setting
 * its `simulator` field to one of these keys (Instructor > Labs > edit).
 * Labs hold check functions, so client components look them up here
 * instead of receiving them as props.
 *
 * Practice labs are for tools that can be simulated faithfully (Docker,
 * Kubernetes, Linux...). AI courses keep normal guided labs, where learners
 * use the real tools with their own accounts. */
export const SIM_LABS: Record<string, SimLabDef> = {
  [dockerFirstContainer.slug]: dockerFirstContainer,
  [dockerDebugContainers.slug]: dockerDebugContainers,
};
