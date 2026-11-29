"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { TrackApiKind } from "@/lib/student-tracks";

type Result = { ok: true; started: boolean } | { ok: false; error: string };

function refresh(kind: TrackApiKind, slug: string) {
  revalidatePath("/student/my-courses/tracks");
  revalidatePath("/student/my-courses");
  revalidatePath("/student");
  const base = kind === "certification" ? "/certifications" : kind === "career_track" ? "/career-tracks" : "/learning-paths";
  revalidatePath(`${base}/${slug}`);
  if (kind === "career_track") revalidatePath(`/learning-paths/${slug}`);
}

export async function setTrackStartedAction(kind: TrackApiKind, slug: string, start: boolean): Promise<Result> {
  try {
    const r = await apiFetch<{ started: boolean }>(`/api/student/tracks/${kind}/${encodeURIComponent(slug)}`, {
      method: start ? "PUT" : "DELETE",
    });
    refresh(kind, slug);
    return { ok: true, started: r.started };
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return { ok: false, error: "Sign in to start this track." };
    return { ok: false, error: start ? "Couldn't start the track. Please try again." : "Couldn't update the track." };
  }
}
