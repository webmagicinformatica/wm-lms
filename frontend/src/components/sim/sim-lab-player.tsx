"use client";

import { DockerLab } from "@/components/sim/docker-lab";
import { SIM_LABS } from "@/lib/sim/labs";

/** Plays the practice lab with this key (a Lab's `simulator` field). */
export function SimLabPlayer({
  simulator,
  courseHref,
  courseLabel,
}: {
  simulator: string;
  courseHref?: string;
  courseLabel?: string;
}) {
  const lab = SIM_LABS[simulator];
  if (!lab) return null;
  return <DockerLab lab={lab} courseHref={courseHref} courseLabel={courseLabel} />;
}
