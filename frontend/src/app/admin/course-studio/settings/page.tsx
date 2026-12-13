import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import type { AIProviderRow } from "@/components/admin/ai-models-manager";
import { StudioSettingsForm } from "@/components/admin/course-studio/settings-form";
import { CARD, SpendMeter } from "@/components/admin/course-studio/ui";
import { VideoPipelineCard } from "@/components/admin/course-studio/video-pipeline-card";
import { apiFetch } from "@/lib/api-client";
import { inr, type PipelineStatus, type StudioSettings, type StudioUsage } from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "AI course studio" };

async function loadProviders(): Promise<AIProviderRow[] | null> {
  try {
    return await apiFetch<AIProviderRow[]>("/api/admin/ai-providers");
  } catch {
    return null;
  }
}

async function loadPipelineStatus(): Promise<PipelineStatus | null> {
  try {
    return await apiFetch<PipelineStatus>("/api/admin/course-studio/pipeline-status");
  } catch {
    return null;
  }
}

export default async function CourseStudioSettingsPage() {
  await requireRole("ADMIN");
  const [settings, usage, providers, pipeline] = await Promise.all([
    apiFetch<StudioSettings>("/api/admin/course-studio/settings"),
    apiFetch<StudioUsage>("/api/admin/course-studio/usage"),
    loadProviders(),
    loadPipelineStatus(),
  ]);

  return (
    <AdminPage
      title="AI course studio"
      description={
        <p className="max-w-3xl">
          Which models write the courses, how much they may spend, the house style, video rendering and the video
          pipeline. Limits apply from the
          next AI call; a job over a limit pauses itself instead of failing.{" "}
          <Link href="/admin/settings" className="text-accent hover:text-accent-hover">
            All settings
          </Link>
        </p>
      }
    >
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,48rem)_minmax(0,22rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          <StudioSettingsForm initial={settings} providers={providers} />
          <VideoPipelineCard
            key={settings.pipeline_course_ids.join(",")}
            hasToken={settings.has_pipeline_token}
            tokenHint={settings.pipeline_token_hint}
            courseIds={settings.pipeline_course_ids}
            status={pipeline}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-6 xl:sticky xl:top-4">
          <SpendMeter usage={usage} billingDay={settings.billing_day} compact />
          {usage.by_model.length > 0 && (
            <section aria-labelledby="by-model" className={CARD}>
              <h2 id="by-model" className="text-sm font-semibold">
                This period by model
              </h2>
              <ul className="mt-3 flex flex-col gap-3">
                {usage.by_model.map((m) => (
                  <li key={m.model} className="flex min-w-0 flex-col gap-0.5 text-sm">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-mono text-xs">{m.model}</span>
                      <span className="font-semibold tabular-nums">{inr(m.cost_inr)}</span>
                    </span>
                    <span className="text-xs text-muted tabular-nums">
                      {m.calls.toLocaleString("en-IN")} calls · {m.input_tokens.toLocaleString("en-IN")} in ·{" "}
                      {m.output_tokens.toLocaleString("en-IN")} out
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {usage.recent.length > 0 && (
            <section aria-labelledby="recent-calls" className={CARD}>
              <h2 id="recent-calls" className="text-sm font-semibold">
                Recent AI calls
              </h2>
              <ul className="mt-3 flex flex-col divide-y divide-border">
                {usage.recent.slice(0, 12).map((r, i) => (
                  <li key={`${r.created_at}-${i}`} className="flex min-w-0 items-baseline justify-between gap-2 py-1.5 text-xs">
                    <span className="min-w-0">
                      {r.job_id ? (
                        <Link href={`/admin/course-studio/${r.job_id}`} className="font-medium hover:text-accent">
                          {r.purpose}
                        </Link>
                      ) : (
                        <span className="font-medium">{r.purpose}</span>
                      )}
                      <span className="block truncate text-muted">
                        {r.model} ·{" "}
                        {new Date(r.created_at).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums">{inr(r.cost_inr)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </AdminPage>
  );
}
