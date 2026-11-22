import { aiPromptBasics } from "@/lib/sim/labs/ai-prompt-basics";
import { dockerFirstContainer } from "@/lib/sim/labs/docker-first-container";
import type { SimLabDef } from "@/lib/sim/types";

/** Every in-browser practice lab, by key. A course lab opts in by setting
 * its `simulator` field to one of these keys (Instructor > Labs > edit).
 * Labs hold check functions, so client components look them up here
 * instead of receiving them as props. */
export const SIM_LABS: Record<string, SimLabDef> = {
  [dockerFirstContainer.slug]: dockerFirstContainer,
  [aiPromptBasics.slug]: aiPromptBasics,
};
