"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { generateServiceTokenAction, revokeServiceTokenAction } from "@/app/admin/integrations/actions";
import { ConfirmDialog } from "@/components/admin/course-studio/confirm-dialog";
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD } from "@/components/admin/course-studio/ui";
import { GithubIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import type { ServiceToken } from "@/lib/service-tokens";

const CONTENT_REPO = "webmagicinformatica/wm-content";
const SECRET_NAME = "LMS_CONTENT_TOKEN";

/** "19 Dec 2026, 4:05 pm" in India time (fixed zone, so server and browser render the same text). */
function when(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Fact({ label, value, note }: { label: string; value: string; note?: string | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-border bg-background p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate text-sm font-medium">{value}</dd>
      {note && <dd className="truncate text-xs text-muted">{note}</dd>}
    </div>
  );
}

/**
 * Settings → Integrations → Content library (P10-11): the token the private
 * wm-content repository uses to load courses into the site. Shown once when
 * made; only a fingerprint is kept. Separate from the video pipeline token.
 */
export function ContentTokenCard({ initial }: { initial: ServiceToken }) {
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState<"generate" | "revoke" | null>(null);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const t = initial;

  async function generate() {
    setBusy(true);
    const r = await generateServiceTokenAction("content");
    setBusy(false);
    if (!toast.fromResult(r)) return;
    setConfirm(null);
    setToken(r.data.token);
    setCopied(false);
    router.refresh();
  }

  async function revoke() {
    setBusy(true);
    const r = await revokeServiceTokenAction("content");
    setBusy(false);
    if (!toast.fromResult(r, "Content library token revoked.")) return;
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

  return (
    <section id="content-library" className={`${CARD} flex scroll-mt-20 flex-col gap-5`} aria-labelledby="content-token-title">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
          <GithubIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 id="content-token-title" className="text-base font-semibold">
            Content library
          </h2>
          <p className="mt-1 text-sm text-muted">
            The private <span className="break-all font-mono text-xs">{CONTENT_REPO}</span> repository holds the lessons,
            labs, quizzes and course lists. Its GitHub workflow uses this token to load a course into the site, so
            content changes no longer need a website deploy.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex min-w-0 flex-wrap items-center gap-2 font-medium">
            Content token
            {t.has_token ? (
              <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                Active · <span className="font-mono">…{t.hint}</span>
              </span>
            ) : (
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-inset ring-border">
                Not set
              </span>
            )}
          </span>
          <div className="flex flex-wrap gap-2">
            {t.has_token && (
              <button type="button" className={BTN_DANGER} onClick={() => setConfirm("revoke")}>
                Revoke
              </button>
            )}
            <button
              type="button"
              className={t.has_token ? BTN_SECONDARY : BTN_PRIMARY}
              onClick={() => setConfirm("generate")}
            >
              {t.has_token ? "Generate a new token" : "Generate token"}
            </button>
          </div>
        </div>

        {t.has_token ? (
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Fact label="Created" value={when(t.created_at) ?? "—"} note={t.created_by_name ? `by ${t.created_by_name}` : null} />
            <Fact
              label="Last used"
              value={when(t.last_used_at) ?? "Not used yet"}
              note={t.last_used_at ? "by the wm-content workflow" : "It shows here after the first import"}
            />
          </dl>
        ) : (
          <p className="text-xs text-muted">
            No token yet, so nothing can load courses into the site. Generate one when you set up the wm-content
            repository.
          </p>
        )}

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
            <p className="text-xs">
              Save it in <span className="break-all font-mono">wm-content</span> → Settings → Secrets and variables →
              Actions as <code className="font-mono font-semibold">{SECRET_NAME}</code>; it won&apos;t be shown again.
              Never paste it in a chat or a file.
            </p>
            <button
              type="button"
              className="w-fit text-xs text-muted underline hover:text-foreground"
              onClick={() => setToken(null)}
            >
              I&apos;ve saved it, hide it
            </button>
          </div>
        )}

        <p className="text-xs text-muted">
          The workflow sends it in the <code className="font-mono">X-Content-Token</code> header. The site keeps only a
          fingerprint of it, so it can be shown just once. The video pipeline&apos;s token can&apos;t be used here.
        </p>
      </div>

      <ConfirmDialog
        open={confirm === "generate"}
        title={t.has_token ? "Replace the content token?" : "Generate the content token?"}
        confirmLabel="Generate"
        pendingLabel="Generating…"
        pending={busy}
        onConfirm={generate}
        onCancel={() => setConfirm(null)}
      >
        <p>The new token is shown once, here, for you to save in GitHub.</p>
        {t.has_token && (
          <p>
            It replaces the old token, which stops working straight away: course imports fail until you update{" "}
            <code className="font-mono">{SECRET_NAME}</code> in wm-content.
          </p>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "revoke"}
        title="Revoke the content token?"
        confirmLabel="Revoke"
        pendingLabel="Revoking…"
        tone="danger"
        pending={busy}
        onConfirm={revoke}
        onCancel={() => setConfirm(null)}
      >
        <p>
          wm-content stops being able to load courses straight away, until you generate a new token. Courses already on
          the site stay as they are.
        </p>
      </ConfirmDialog>
    </section>
  );
}
