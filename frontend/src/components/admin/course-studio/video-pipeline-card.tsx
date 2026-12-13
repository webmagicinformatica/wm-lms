"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  generatePipelineTokenAction,
  revokePipelineTokenAction,
  savePipelineCoursesAction,
} from "@/app/admin/course-studio/actions";
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import type { PipelineStatus } from "@/lib/course-studio";

import { ConfirmDialog } from "./confirm-dialog";
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT } from "./ui";

const RENDER_REPO = "webmagicinformatica/wm-course-renderer";
const API_HOST = "api.webmagicinformatica.com";

const STATUS_LABEL: Record<string, string> = {
  COMING_SOON: "Coming soon",
  DRAFT: "Draft",
  PUBLISHED: "Published",
};

const count = (n: number) => n.toLocaleString("en-IN");

function Stat({ label, value, hint, wide = false }: { label: string; value: number; hint: string; wide?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 rounded-lg border border-border bg-background p-3 ${wide ? "col-span-2 sm:col-span-1" : ""}`}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{count(value)}</dd>
      <dd className="text-xs text-muted">{hint}</dd>
    </div>
  );
}

/**
 * Settings → AI course studio → Video pipeline (Phase 8d): the token the
 * external pipeline uses (shown once), what it has done so far, and which
 * courses get videos first. Nothing here uses the Azure credit.
 */
export function VideoPipelineCard({
  hasToken,
  tokenHint,
  courseIds,
  status,
}: {
  hasToken: boolean;
  tokenHint: string | null;
  courseIds: string[];
  status: PipelineStatus | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState<"generate" | "revoke" | null>(null);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [order, setOrder] = useState<string[]>(courseIds);
  const [adding, setAdding] = useState("");
  const [saving, setSaving] = useState(false);

  const courses = status?.courses ?? [];
  const byId = new Map(courses.map((c) => [c.id, c]));
  const available = courses.filter((c) => !order.includes(c.id));
  const dirty = order.join(",") !== courseIds.join(",");

  async function generate() {
    setBusy(true);
    const r = await generatePipelineTokenAction();
    setBusy(false);
    if (!toast.fromResult(r)) return;
    setConfirm(null);
    setToken(r.data);
    setCopied(false);
    router.refresh();
  }

  async function revoke() {
    setBusy(true);
    const r = await revokePipelineTokenAction();
    setBusy(false);
    if (!toast.fromResult(r, "Pipeline token revoked.")) return;
    setConfirm(null);
    setToken(null);
    router.refresh();
  }

  async function copy() {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it by hand.");
    }
  }

  function move(index: number, by: -1 | 1) {
    setOrder((ids) => {
      const next = [...ids];
      const [id] = next.splice(index, 1);
      next.splice(index + by, 0, id);
      return next;
    });
  }

  function add() {
    if (!adding) return;
    setOrder((ids) => (ids.includes(adding) ? ids : [...ids, adding]));
    setAdding("");
  }

  async function saveOrder() {
    setSaving(true);
    const r = await savePipelineCoursesAction(order);
    setSaving(false);
    if (!toast.fromResult(r, "Course order saved.")) return;
    setOrder(r.data.pipeline_course_ids);
    router.refresh();
  }

  return (
    <section id="pipeline" className={`${CARD} flex scroll-mt-20 flex-col gap-5`} aria-labelledby="pipeline-title">
      <div>
        <h2 id="pipeline-title" className="text-base font-semibold">
          Video pipeline
        </h2>
        <p className="mt-1 text-sm text-muted">
          Gives lessons that only have text a narrated video. A scheduled Claude session writes the scripts from each
          lesson&apos;s own text, GitHub renders the videos, and they go on the lesson (and to YouTube once it&apos;s set up).
          It never uses the Azure credit and works while the studio is off. It only adds a video to a lesson that has
          none (it may redo its own video for 3 days after adding it, and move it to YouTube once), and the video shows everywhere that lesson is
          used. It can&apos;t publish anything or change a video someone else added.
        </p>
      </div>

      {/* Token */}
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex min-w-0 flex-wrap items-center gap-2 font-medium">
            Pipeline token
            {hasToken ? (
              <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                Set · <span className="font-mono">…{tokenHint}</span>
              </span>
            ) : (
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-inset ring-border">
                Not set
              </span>
            )}
          </span>
          <div className="flex flex-wrap gap-2">
            {hasToken && (
              <button type="button" className={BTN_DANGER} onClick={() => setConfirm("revoke")}>
                Revoke
              </button>
            )}
            <button type="button" className={BTN_SECONDARY} onClick={() => setConfirm("generate")}>
              {hasToken ? "Generate a new token" : "Generate token"}
            </button>
          </div>
        </div>
        <p className="text-xs text-muted">
          The pipeline sends it in the <code className="font-mono">X-Pipeline-Token</code> header. The LMS keeps only a
          fingerprint of it, so it can be shown just once.
        </p>
        {token && (
          <div role="status" className="flex flex-col gap-2 rounded-md border border-accent/50 bg-accent/10 p-3">
            <p className="font-medium">Copy this token now. It won&apos;t be shown again.</p>
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
              <code className="min-w-0 flex-1 select-all break-all rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs">
                {token}
              </code>
              <button type="button" className={`${BTN_PRIMARY} shrink-0`} onClick={copy}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-xs font-medium">Save it in two places:</p>
            <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-xs">
              <li>
                As the GitHub secret <code className="font-mono font-semibold">LMS_PIPELINE_TOKEN</code> in{" "}
                <span className="break-all font-mono">{RENDER_REPO}</span> → Settings → Secrets and variables → Actions.
              </li>
              <li>
                In Claude&apos;s credential form: host <code className="break-all font-mono font-semibold">{API_HOST}</code>,
                header <code className="font-mono font-semibold">X-Pipeline-Token</code>.
              </li>
            </ol>
            <button type="button" className="w-fit text-xs text-muted underline hover:text-foreground" onClick={() => setToken(null)}>
              I&apos;ve saved it, hide it
            </button>
          </div>
        )}
      </div>

      {/* Progress */}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Progress</h3>
        {status ? (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Stat label="Waiting" value={status.remaining_lessons} hint="lessons need a video" wide />
            <Stat label="Being made" value={status.claimed} hint="claimed this week" />
            <Stat label="On the site" value={status.attached_blob} hint="video from storage" />
            <Stat label="On YouTube" value={status.attached_youtube} hint="unlisted videos" />
            <Stat label="Empty courses" value={status.empty_courses} hint="need an outline" />
          </dl>
        ) : (
          <p role="status" className="rounded-md bg-background px-3 py-2 text-sm text-muted">
            Couldn&apos;t load the numbers just now. Reload the page to try again.
          </p>
        )}
      </div>

      {/* Priority */}
      <div className="flex flex-col gap-2">
        <div>
          <h3 className="text-sm font-semibold">Courses first</h3>
          <p className="mt-0.5 text-xs text-muted">
            Lessons from these courses get videos first, in this order. After them come coming-soon courses, then drafts,
            then published courses, oldest first.
          </p>
        </div>
        {order.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {order.map((id, i) => {
              const c = byId.get(id);
              return (
                <li key={id} className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background py-1.5 pl-3 pr-1.5">
                  <span className="w-5 shrink-0 text-xs font-semibold text-muted tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{c?.title ?? "A course the pipeline can't use now"}</span>
                    {c && (
                      <span className="block truncate text-xs text-muted">
                        {STATUS_LABEL[c.status] ?? c.status} · {count(c.remaining_lessons)} waiting
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center">
                    <button
                      type="button"
                      aria-label={`Move ${c?.title ?? "course"} up`}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-foreground disabled:opacity-30"
                    >
                      <ChevronUpIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${c?.title ?? "course"} down`}
                      disabled={i === order.length - 1}
                      onClick={() => move(i, 1)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-foreground disabled:opacity-30"
                    >
                      <ChevronDownIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${c?.title ?? "course"}`}
                      onClick={() => setOrder((ids) => ids.filter((x) => x !== id))}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-danger/10 hover:text-danger"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted">
            No courses picked: the pipeline follows the default order.
          </p>
        )}
        {available.length > 0 && (
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
            <select
              aria-label="Course to add"
              className={`${INPUT} sm:flex-1`}
              value={adding}
              onChange={(e) => setAdding(e.target.value)}
            >
              <option value="">Add a course…</option>
              {available.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({STATUS_LABEL[c.status] ?? c.status}, {count(c.remaining_lessons)} waiting)
                </option>
              ))}
            </select>
            <button type="button" className={`${BTN_SECONDARY} shrink-0`} disabled={!adding} onClick={add}>
              <PlusIcon className="h-4 w-4" /> Add
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={`${BTN_PRIMARY} shrink-0 px-5`} disabled={!dirty || saving} onClick={saveOrder}>
            {saving ? "Saving…" : "Save order"}
          </button>
          {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
        </div>
      </div>

      <ConfirmDialog
        open={confirm === "generate"}
        title={hasToken ? "Replace the pipeline token?" : "Generate the pipeline token?"}
        confirmLabel="Generate"
        pendingLabel="Generating…"
        pending={busy}
        onConfirm={generate}
        onCancel={() => setConfirm(null)}
      >
        <p>The new token is shown once, here, for you to save in GitHub and in Claude.</p>
        {hasToken && (
          <p>
            It replaces the old token, which stops working straight away: the pipeline pauses until you update{" "}
            <code className="font-mono">LMS_PIPELINE_TOKEN</code> in GitHub and the credential in Claude.
          </p>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "revoke"}
        title="Revoke the pipeline token?"
        confirmLabel="Revoke"
        pendingLabel="Revoking…"
        tone="danger"
        pending={busy}
        onConfirm={revoke}
        onCancel={() => setConfirm(null)}
      >
        <p>
          The pipeline stops straight away: it can&apos;t claim lessons or attach videos until you generate a new token.
          Videos already on lessons stay.
        </p>
      </ConfirmDialog>
    </section>
  );
}
