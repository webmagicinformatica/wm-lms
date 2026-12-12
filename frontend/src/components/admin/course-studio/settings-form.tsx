"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { generateRenderSecretAction, saveStudioSettingsAction } from "@/app/admin/course-studio/actions";
import type { AIProviderRow } from "@/components/admin/ai-models-manager";
import { PlusIcon, TrashIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { num, ordinal, type ModelPrice, type StudioSettings } from "@/lib/course-studio";

import { ConfirmDialog } from "./confirm-dialog";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT } from "./ui";

type PriceRow = { key: number; model: string; in: string; cached_in: string; out: string };

let rowKey = 1;
const priceRows = (prices: Record<string, ModelPrice>): PriceRow[] =>
  Object.entries(prices ?? {}).map(([model, p]) => ({
    key: rowKey++,
    model,
    in: String(p.in ?? 0),
    cached_in: String(p.cached_in ?? 0),
    out: String(p.out ?? 0),
  }));

function Toggle({
  checked,
  onChange,
  title,
  text,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  text: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]" />
      <span className="min-w-0">
        <span className="font-medium">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
    </label>
  );
}

function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function StudioSettingsForm({ initial, providers }: { initial: StudioSettings; providers: AIProviderRow[] | null }) {
  const router = useRouter();
  const toast = useToast();
  const [s, setS] = useState(() => ({
    enabled: initial.enabled,
    provider_id: initial.provider_id ?? "",
    main_model: initial.main_model,
    light_model: initial.light_model,
    period_cap_inr: String(num(initial.period_cap_inr)),
    daily_cap_inr: String(num(initial.daily_cap_inr)),
    billing_day: String(initial.billing_day),
    usd_inr: String(num(initial.usd_inr)),
    brand_name: initial.brand_name ?? "",
    style_notes: initial.style_notes ?? "",
    render_repo: initial.render_repo ?? "",
    render_workflow: initial.render_workflow ?? "",
    render_enabled: initial.render_enabled,
  }));
  const [prices, setPrices] = useState<PriceRow[]>(() => priceRows(initial.prices));
  const [token, setToken] = useState("");
  const [clearToken, setClearToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secretOpen, setSecretOpen] = useState(false);
  const [secretBusy, setSecretBusy] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => setS((prev) => ({ ...prev, [k]: v }));
  const setPrice = (key: number, patch: Partial<PriceRow>) =>
    setPrices((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const pricedModels = new Set(prices.map((p) => p.model.trim()).filter(Boolean));
  const missingPrices = [s.main_model, s.light_model].filter((m) => m.trim() && !pricedModels.has(m.trim()));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const priceMap: Record<string, ModelPrice> = {};
    for (const p of prices) {
      const model = p.model.trim();
      if (!model) continue;
      priceMap[model] = { in: Number(p.in) || 0, cached_in: Number(p.cached_in) || 0, out: Number(p.out) || 0 };
    }
    setBusy(true);
    const r = await saveStudioSettingsAction({
      enabled: s.enabled,
      provider_id: s.provider_id || null,
      main_model: s.main_model.trim(),
      light_model: s.light_model.trim(),
      period_cap_inr: Number(s.period_cap_inr) || 0,
      daily_cap_inr: Number(s.daily_cap_inr) || 0,
      billing_day: Number(s.billing_day) || 1,
      usd_inr: Number(s.usd_inr) || 0,
      prices: priceMap,
      brand_name: s.brand_name.trim(),
      style_notes: s.style_notes,
      render_repo: s.render_repo.trim(),
      render_workflow: s.render_workflow.trim(),
      render_enabled: s.render_enabled,
      ...(clearToken ? { github_token: "" } : token.trim() ? { github_token: token.trim() } : {}),
    });
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      toast.error(r.error);
      return;
    }
    toast.success("Settings saved.");
    setToken("");
    setClearToken(false);
    router.refresh();
  }

  async function generateSecret() {
    setSecretBusy(true);
    const r = await generateRenderSecretAction();
    setSecretBusy(false);
    if (!toast.fromResult(r)) return;
    setSecretOpen(false);
    setSecret(r.data);
    setCopied(false);
    router.refresh();
  }

  async function copySecret() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it by hand.");
    }
  }

  const activeProvider = providers?.find((p) => p.is_active);

  return (
    <>
      <form onSubmit={save} className="flex min-w-0 flex-col gap-6">
        <section className={CARD}>
          <Toggle
            checked={s.enabled}
            onChange={(v) => set("enabled", v)}
            title="Studio is on"
            text="When off, no new courses can be started and running jobs wait. Nothing already written is touched."
          />
        </section>

        <section className={`${CARD} flex flex-col gap-4`} aria-labelledby="models-title">
          <div>
            <h2 id="models-title" className="text-base font-semibold">
              Models
            </h2>
            <p className="mt-1 text-sm text-muted">
              Deployment names on the Azure OpenAI connection, paid from the Azure credit. The main model writes scripts, reviews
              and scene plans; the light model writes reading text and quizzes.
            </p>
          </div>
          <Field
            label="Connection"
            hint={
              <>
                Keys and endpoints live in{" "}
                <Link href="/admin/ai-models" className="text-accent underline hover:text-accent-hover">
                  AI models
                </Link>
                .
              </>
            }
          >
            {providers ? (
              <select className={INPUT} value={s.provider_id} onChange={(e) => set("provider_id", e.target.value)}>
                <option value="">
                  Same as the active connection{activeProvider ? ` (${activeProvider.name})` : ""}
                </option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.kind === "azure_openai" ? " · Azure OpenAI" : ""}
                  </option>
                ))}
              </select>
            ) : (
              <p className="rounded-md border border-border bg-background px-3 py-2 text-sm">
                {initial.provider_name ?? "The active connection"}
              </p>
            )}
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Main model (deployment)" hint="Default gpt-5-5.">
              <input className={`${INPUT} font-mono`} value={s.main_model} onChange={(e) => set("main_model", e.target.value)} required />
            </Field>
            <Field label="Light model (deployment)" hint="Default gpt-4.1-mini.">
              <input className={`${INPUT} font-mono`} value={s.light_model} onChange={(e) => set("light_model", e.target.value)} required />
            </Field>
          </div>
        </section>

        <section className={`${CARD} flex flex-col gap-4`} aria-labelledby="limits-title">
          <div>
            <h2 id="limits-title" className="text-base font-semibold">
              Spend limits
            </h2>
            <p className="mt-1 text-sm text-muted">
              The studio checks these before every AI call and pauses the job when one is reached, so the website always keeps
              its share of the credit. The period runs from the {ordinal(Number(s.billing_day) || 1)} of one month to the day
              before the {ordinal(Number(s.billing_day) || 1)} of the next.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Limit per billing period (₹)">
              <input className={INPUT} type="number" min={0} step="1" inputMode="numeric" value={s.period_cap_inr} onChange={(e) => set("period_cap_inr", e.target.value)} required />
            </Field>
            <Field label="Limit per day (₹)" hint="Days run midnight to midnight, India time.">
              <input className={INPUT} type="number" min={0} step="1" inputMode="numeric" value={s.daily_cap_inr} onChange={(e) => set("daily_cap_inr", e.target.value)} required />
            </Field>
            <Field label="Credit renews on day" hint="Day of the month the Azure credit resets (1–28).">
              <input className={INPUT} type="number" min={1} max={28} inputMode="numeric" value={s.billing_day} onChange={(e) => set("billing_day", e.target.value)} required />
            </Field>
            <Field label="US$ to ₹ rate" hint="Azure prices are in dollars; costs are shown in rupees.">
              <input className={INPUT} type="number" min={1} step="0.01" inputMode="decimal" value={s.usd_inr} onChange={(e) => set("usd_inr", e.target.value)} required />
            </Field>
          </div>
        </section>

        <section className={`${CARD} flex flex-col gap-4`} aria-labelledby="prices-title">
          <div>
            <h2 id="prices-title" className="text-base font-semibold">
              Price table
            </h2>
            <p className="mt-1 text-sm text-muted">
              US$ per million tokens, from the Azure pricing page. Used to work out what each call cost and when a limit is
              reached; it doesn&apos;t change what Azure bills.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            {prices.map((p) => (
              <div key={p.key} className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-background p-3 sm:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))_auto] sm:items-end">
                <div className="col-span-3 flex items-end gap-2 sm:col-span-1">
                  <Field label="Model">
                    <input className={`${INPUT} font-mono`} value={p.model} onChange={(e) => setPrice(p.key, { model: e.target.value })} placeholder="deployment name" />
                  </Field>
                  <button
                    type="button"
                    aria-label={`Remove ${p.model || "row"}`}
                    onClick={() => setPrices((rows) => rows.filter((r) => r.key !== p.key))}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-danger/10 hover:text-danger sm:hidden"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
                <Field label="Input">
                  <input className={INPUT} type="number" min={0} step="any" inputMode="decimal" value={p.in} onChange={(e) => setPrice(p.key, { in: e.target.value })} />
                </Field>
                <Field label="Cached">
                  <input className={INPUT} type="number" min={0} step="any" inputMode="decimal" value={p.cached_in} onChange={(e) => setPrice(p.key, { cached_in: e.target.value })} />
                </Field>
                <Field label="Output">
                  <input className={INPUT} type="number" min={0} step="any" inputMode="decimal" value={p.out} onChange={(e) => setPrice(p.key, { out: e.target.value })} />
                </Field>
                <button
                  type="button"
                  aria-label={`Remove ${p.model || "row"}`}
                  onClick={() => setPrices((rows) => rows.filter((r) => r.key !== p.key))}
                  className="hidden h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-danger/10 hover:text-danger sm:inline-flex"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              className={`${BTN_SECONDARY} w-fit`}
              onClick={() => setPrices((rows) => [...rows, { key: rowKey++, model: "", in: "0", cached_in: "0", out: "0" }])}
            >
              <PlusIcon className="h-4 w-4" /> Add model
            </button>
            {missingPrices.length > 0 && (
              <p role="status" className="text-sm text-warning">
                No price for {missingPrices.join(" and ")}: its calls would be counted as free and the limits wouldn&apos;t
                see them.
              </p>
            )}
          </div>
        </section>

        <section className={`${CARD} flex flex-col gap-4`} aria-labelledby="style-title">
          <div>
            <h2 id="style-title" className="text-base font-semibold">
              Brand and style
            </h2>
            <p className="mt-1 text-sm text-muted">
              Built-in rules already keep the tone calm and classroom-like (no exclamation marks, no lesson numbers on screen,
              about 145 words a minute). Add your own on top.
            </p>
          </div>
          <Field label="Brand name" hint="Shown in the videos' title and closing scenes.">
            <input className={INPUT} value={s.brand_name} onChange={(e) => set("brand_name", e.target.value)} maxLength={200} required />
          </Field>
          <Field label="Style notes" hint="Added to every prompt. Short, plain rules work best.">
            <textarea
              className={`${INPUT} min-h-32`}
              value={s.style_notes}
              onChange={(e) => set("style_notes", e.target.value)}
              maxLength={5000}
              placeholder="e.g. Use Indian examples (UPI, IRCTC) where they fit. Prefer AWS over GCP in examples."
            />
          </Field>
        </section>

        <section id="render" className={`${CARD} flex scroll-mt-20 flex-col gap-4`} aria-labelledby="render-title">
          <div>
            <h2 id="render-title" className="text-base font-semibold">
              Video rendering
            </h2>
            <p className="mt-1 text-sm text-muted">
              Narrated videos are made on GitHub Actions (free): the Kokoro voice reads the script and a headless browser
              draws the scenes. Each finished video replaces the lesson&apos;s text-only version in the draft course. Nothing
              is published.
            </p>
          </div>
          <Toggle
            checked={s.render_enabled}
            onChange={(v) => set("render_enabled", v)}
            title="Video rendering is on"
            text="Needs the GitHub token and the render secret below."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Renderer repository" hint="owner/name">
              <input className={`${INPUT} font-mono`} value={s.render_repo} onChange={(e) => set("render_repo", e.target.value)} />
            </Field>
            <Field label="Workflow file">
              <input className={`${INPUT} font-mono`} value={s.render_workflow} onChange={(e) => set("render_workflow", e.target.value)} />
            </Field>
          </div>

          <div className="flex flex-col gap-1 text-sm">
            <span className="flex flex-wrap items-center gap-2 font-medium">
              GitHub token
              {initial.has_github_token && !clearToken ? (
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">Saved</span>
              ) : (
                <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-inset ring-border">Not set</span>
              )}
            </span>
            <input
              className={INPUT}
              type="password"
              autoComplete="off"
              aria-label="GitHub token"
              value={token}
              disabled={clearToken}
              onChange={(e) => setToken(e.target.value)}
              placeholder={initial.has_github_token ? "Saved. Leave blank to keep it, or paste a new one." : "github_pat_…"}
            />
            <span className="text-xs text-muted">
              A fine-grained token for {s.render_repo || "the renderer repository"} only, with <strong>Actions: read and write</strong>.
              Stored encrypted and never shown again.
            </span>
            {initial.has_github_token && (
              <label className="mt-1 flex items-center gap-2 text-xs">
                <input type="checkbox" checked={clearToken} onChange={(e) => setClearToken(e.target.checked)} className="h-4 w-4" />
                Remove the saved token when I save
              </label>
            )}
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-2 font-medium">
                Render secret
                {initial.has_render_secret ? (
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">Set</span>
                ) : (
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-inset ring-border">Not set</span>
                )}
              </span>
              <button type="button" className={BTN_SECONDARY} onClick={() => setSecretOpen(true)}>
                {initial.has_render_secret ? "Generate a new secret" : "Generate render secret"}
              </button>
            </div>
            <p className="text-xs text-muted">
              Lets the renderer prove it&apos;s ours when it fetches a script and reports a finished video. The LMS keeps it
              encrypted; you paste it into GitHub once.
            </p>
            {secret && (
              <div role="status" className="flex flex-col gap-2 rounded-md border border-accent/50 bg-accent/10 p-3">
                <p className="font-medium">Copy this secret now. It won&apos;t be shown again.</p>
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                  <code className="min-w-0 flex-1 select-all break-all rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs">
                    {secret}
                  </code>
                  <button type="button" className={`${BTN_PRIMARY} shrink-0`} onClick={copySecret}>
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="text-xs">
                  Paste it as the repository secret <code className="font-mono font-semibold">RENDER_SHARED_SECRET</code> in GitHub
                  → <span className="break-all">webmagicinformatica/wm-course-renderer</span> → Settings → Secrets and variables
                  → Actions.
                </p>
                <button type="button" className="w-fit text-xs text-muted underline hover:text-foreground" onClick={() => setSecret(null)}>
                  I&apos;ve saved it, hide it
                </button>
              </div>
            )}
          </div>
        </section>

        {error && (
          <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={busy} className={`${BTN_PRIMARY} shrink-0 whitespace-nowrap px-5`}>
            {busy ? "Saving…" : "Save settings"}
          </button>
          <span className="text-xs text-muted">The render secret is saved as soon as it&apos;s generated.</span>
        </div>
      </form>

      <ConfirmDialog
        open={secretOpen}
        title={initial.has_render_secret ? "Replace the render secret?" : "Generate the render secret?"}
        confirmLabel="Generate"
        pendingLabel="Generating…"
        pending={secretBusy}
        onConfirm={generateSecret}
        onCancel={() => setSecretOpen(false)}
      >
        <p>The new secret is shown once, here, for you to paste into GitHub.</p>
        {initial.has_render_secret && (
          <p>
            The old one stops working straight away: videos can&apos;t render until you update{" "}
            <code className="font-mono">RENDER_SHARED_SECRET</code> in GitHub.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
