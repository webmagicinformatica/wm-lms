import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { ItemActions } from "@/components/admin/course-studio/job-controls";
import { MarkdownView } from "@/components/admin/course-studio/markdown-view";
import { CARD } from "@/components/admin/course-studio/ui";
import { CheckCircleIcon, ExternalLinkIcon } from "@/components/ui/icons";
import { apiFetch, apiFetchOrNotFound } from "@/lib/api-client";
import {
  ITEM_STATUS,
  NEUTRAL_CHIP,
  RENDER_STATUS,
  formatSeconds,
  inr,
  quizQuestionsOf,
  stepLabel,
  type ScriptLine,
  type StudioItemDetail,
  type StudioJobDetail,
  type StudioSettings,
} from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "AI course studio" };

type Scene = {
  id?: string;
  template?: string;
  title?: string;
  items?: unknown[];
  code?: string;
  cues?: { line?: string; keyword?: string; action?: string }[];
};

function scenesOf(plan: unknown): Scene[] {
  if (!plan || typeof plan !== "object") return [];
  const scenes = (plan as { scenes?: unknown }).scenes;
  return Array.isArray(scenes) ? (scenes.filter((s) => s && typeof s === "object") as Scene[]) : [];
}

/** A scene item can be a string or a small object ({label, text}, {left, right}, …): show it readably. */
function itemText(v: unknown): string {
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (v && typeof v === "object") {
    return Object.values(v as Record<string, unknown>)
      .filter((x) => typeof x === "string" || typeof x === "number")
      .join(" — ");
  }
  return "";
}

/** Consecutive script lines that share a scene, in order. */
function groupByScene(lines: ScriptLine[]): { scene: string; lines: ScriptLine[] }[] {
  const groups: { scene: string; lines: ScriptLine[] }[] = [];
  for (const line of lines) {
    const last = groups[groups.length - 1];
    if (last && last.scene === line.scene) last.lines.push(line);
    else groups.push({ scene: line.scene, lines: [line] });
  }
  return groups;
}

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${CARD} flex min-w-0 scroll-mt-20 flex-col gap-3`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id={`${id}-title`} className="text-base font-semibold">
          {title}
        </h2>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export default async function CourseStudioItemPage({ params }: { params: Promise<{ id: string; itemId: string }> }) {
  await requireRole("ADMIN");
  const { id, itemId } = await params;
  const [item, job, settings] = await Promise.all([
    apiFetchOrNotFound<StudioItemDetail>(`/api/admin/course-studio/jobs/${id}/items/${itemId}`),
    apiFetchOrNotFound<StudioJobDetail>(`/api/admin/course-studio/jobs/${id}`),
    apiFetch<StudioSettings>("/api/admin/course-studio/settings"),
  ]);

  const status = ITEM_STATUS[item.status] ?? ITEM_STATUS.queued;
  const render = RENDER_STATUS[item.render_status] ?? RENDER_STATUS.none;
  const lines = item.script?.lines ?? [];
  const words = lines.reduce((n, l) => n + (l.say || l.text || "").split(/\s+/).filter(Boolean).length, 0);
  const scenes = scenesOf(item.scene_plan);
  const questions = quizQuestionsOf(item.quiz);
  const jobTitle = job.course_title || job.outline?.title || job.topic;
  const sectionTitle = job.outline?.sections?.[item.section_index]?.title;
  const live = item.status === "running" || item.status === "queued" || item.render_status === "queued" || item.render_status === "rendering";

  // Back to where this item is worked on: its lesson in the course editor, else the new course's outline.
  const editorHref = job.course_id
    ? `/instructor/courses/${job.course_id}/edit?tab=curriculum${item.lesson_id ? `&item=lesson:${item.lesson_id}` : ""}`
    : null;
  const backHref = editorHref ?? `/instructor/courses/new/ai/${job.id}`;

  // Only the list fields go to the client component, not the whole script.
  const summary = job.items.find((i) => i.id === item.id) ?? item;

  const parts = [
    lines.length > 0 && { id: "script", label: "Narration" },
    scenes.length > 0 && { id: "scenes", label: "Scene plan" },
    item.body_md && { id: "reading", label: "Reading text" },
    questions.length > 0 && { id: "quiz", label: "Quiz" },
    item.lab_md && { id: "lab", label: "Lab guide" },
    item.review_notes && { id: "review", label: "Review notes" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <AdminPage
      width="form"
      title={<span className="break-words">{item.title}</span>}
      description={
        <div className="flex flex-col gap-2">
          <nav aria-label="Breadcrumb">
            <Link href={backHref} className="break-words text-accent hover:text-accent-hover">
              ← {jobTitle}
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={NEUTRAL_CHIP}>{item.kind === "lab" ? "Lab" : "Lesson"}</span>
            <span className={status.className}>{status.label}</span>
            {item.status !== "done" && stepLabel(item.step) && <span className={NEUTRAL_CHIP}>Next: {stepLabel(item.step)}</span>}
            {item.kind === "lesson" && (
              <span className={render.className}>
                {render.label}
                {item.render_status === "done" && formatSeconds(item.video_seconds) ? ` · ${formatSeconds(item.video_seconds)}` : ""}
              </span>
            )}
            <span className="text-xs tabular-nums">Cost {inr(item.cost_inr)}</span>
            {sectionTitle && <span className="text-xs">Section: {sectionTitle}</span>}
          </div>
        </div>
      }
    >
      <AutoRefresh active={live} />
      <div className="flex flex-wrap items-center gap-3">
        <ItemActions jobId={job.id} item={summary} jobStatus={job.status} renderEnabled={settings.render_enabled} size="normal" />
        {job.course_id && item.lesson_id && (
          <Link
            href={editorHref ?? `/instructor/courses/${job.course_id}/edit`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover"
          >
            Edit in the course editor <ExternalLinkIcon className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {item.error && item.status === "failed" && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {item.error}
        </p>
      )}
      {item.render_error && item.render_status === "failed" && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          Video render failed: {item.render_error}
        </p>
      )}

      {parts.length > 1 && (
        <nav aria-label="On this page" className="flex flex-wrap gap-2">
          {parts.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="rounded-full border border-border px-3 py-1.5 text-sm text-muted hover:border-accent/60 hover:text-foreground">
              {p.label}
            </a>
          ))}
        </nav>
      )}

      {parts.length === 0 && (
        <p className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center text-sm text-muted">
          {item.status === "failed"
            ? "Nothing was written for this item yet. Retry it to try again."
            : "Nothing written yet. This page updates itself as each step finishes."}
        </p>
      )}

      {lines.length > 0 && (
        <Section
          id="script"
          title="Narration script"
          note={`${lines.length} lines · ${words} words · about ${Math.max(1, Math.round(words / 145))} min spoken`}
        >
          {item.script?.subtitle && <p className="text-sm text-muted">{item.script.subtitle}</p>}
          <div className="flex flex-col gap-4">
            {groupByScene(lines).map((group, gi) => (
              <div key={`${group.scene}-${gi}`} className="flex min-w-0 flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Scene {group.scene}</p>
                <ol className="flex flex-col gap-2 border-l-2 border-accent/40 pl-3">
                  {group.lines.map((line) => (
                    <li key={line.id} className="flex min-w-0 flex-col gap-1">
                      <p className="break-words text-sm leading-relaxed">
                        {line.emo && <span className={`${NEUTRAL_CHIP} mr-2 align-middle`}>{line.emo}</span>}
                        {line.text}
                      </p>
                      {(line.cap || line.say) && (
                        <div className="flex flex-col gap-0.5 text-xs text-muted">
                          {line.cap && (
                            <span className="break-words">
                              <span className="font-medium text-foreground">On screen:</span> {line.cap}
                            </span>
                          )}
                          {line.say && (
                            <span className="break-words">
                              <span className="font-medium text-foreground">Spoken as:</span> {line.say}
                            </span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </Section>
      )}

      {scenes.length > 0 && (
        <Section id="scenes" title="Scene plan" note="What the video shows while each part is spoken">
          <ol className="flex flex-col gap-3">
            {scenes.map((scene, i) => (
              <li key={scene.id ?? i} className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-background p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted">{scene.id ?? i + 1}</span>
                  {scene.template && <span className={NEUTRAL_CHIP}>{scene.template}</span>}
                  {scene.title && <span className="break-words text-sm font-medium">{scene.title}</span>}
                </div>
                {Array.isArray(scene.items) && scene.items.length > 0 && (
                  <ul className="list-disc pl-5 text-sm">
                    {scene.items.map((it, j) => (
                      <li key={j} className="break-words">
                        {itemText(it)}
                      </li>
                    ))}
                  </ul>
                )}
                {scene.code && (
                  <pre className="max-w-full overflow-x-auto rounded-md bg-slate-900 p-3 text-xs text-slate-100">
                    <code>{scene.code}</code>
                  </pre>
                )}
                {Array.isArray(scene.cues) && scene.cues.length > 0 && (
                  <p className="break-words text-xs text-muted">
                    Cues:{" "}
                    {scene.cues
                      .map((c) => [c.line && `line ${c.line}`, c.keyword && `“${c.keyword}”`, c.action].filter(Boolean).join(" → "))
                      .join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {item.body_md && (
        <Section id="reading" title="Reading text" note="Shown under the video in the lesson">
          <MarkdownView source={item.body_md} />
        </Section>
      )}

      {questions.length > 0 && (
        <Section id="quiz" title="Quiz" note={`${questions.length} question${questions.length === 1 ? "" : "s"}`}>
          <ol className="flex flex-col gap-5">
            {questions.map((q, qi) => (
              <li key={qi} className="flex min-w-0 flex-col gap-2">
                <p className="break-words text-sm font-medium">
                  {qi + 1}. {q.prompt}
                </p>
                <ul className="flex flex-col gap-1.5">
                  {q.options.map((opt, oi) => {
                    const correct = oi === q.correct_index;
                    return (
                      <li
                        key={oi}
                        className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${
                          correct ? "border-success/40 bg-success/10" : "border-border bg-background"
                        }`}
                      >
                        {correct ? (
                          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <span aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 rounded-full border border-border" />
                        )}
                        <span className="min-w-0 break-words">
                          {opt}
                          {correct && <span className="sr-only"> (correct answer)</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && <p className="break-words text-xs text-muted">Why: {q.explanation}</p>}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {item.lab_md && (
        <Section id="lab" title="Lab guide">
          <MarkdownView source={item.lab_md} />
        </Section>
      )}

      {item.review_notes && (
        <Section id="review" title="Review notes" note="What the reviewer checked and changed">
          <MarkdownView source={item.review_notes} />
        </Section>
      )}
    </AdminPage>
  );
}
