import "server-only";

import { apiFetch } from "@/lib/api-client";
import type { StudioSettings } from "@/lib/course-studio";
import { PATH_AI_API, type PathKind, type Proposal } from "@/lib/path-ai";

/** Whether to show the AI parts (studio switched on). Any failure hides them. */
export async function pathAiEnabled(): Promise<boolean> {
  try {
    const s = await apiFetch<StudioSettings>("/api/admin/course-studio/settings");
    return Boolean(s.enabled);
  } catch {
    return false;
  }
}

/** Proposals for a path/certification (newest first), or for a kind when no target. Null on failure. */
export async function loadProposals(
  kind: PathKind,
  targetId?: string,
  action?: "build" | "improve" | "domains",
): Promise<Proposal[] | null> {
  const q = new URLSearchParams({ kind, ...(targetId ? { target_id: targetId } : {}), ...(action ? { action } : {}) });
  try {
    return await apiFetch<Proposal[]>(`${PATH_AI_API}/proposals?${q}`);
  } catch {
    return null;
  }
}
