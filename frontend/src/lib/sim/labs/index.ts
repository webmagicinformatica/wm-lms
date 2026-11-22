import { dockerFirstContainer, type SimLab } from "@/lib/sim/labs/docker-first-container";

/** Every simulated lab, by slug. Labs hold check functions, so client
 * components look them up here instead of receiving them as props. */
export const SIM_LABS: Record<string, SimLab> = {
  [dockerFirstContainer.slug]: dockerFirstContainer,
};
