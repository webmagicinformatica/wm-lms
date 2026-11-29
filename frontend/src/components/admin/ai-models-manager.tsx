"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  activateProviderAction,
  deleteProviderAction,
  listModelsAction,
  saveProviderAction,
  testProviderAction,
} from "@/app/admin/ai-models/actions";

export type AIProviderRow = {
  id: string;
  name: string;
  kind: "anthropic" | "openai_compatible" | "azure_openai";
  base_url: string | null;
  model: string;
  has_key: boolean;
  key_hint: string | null;
  is_active: boolean;
};

export type ModelOption = { id: string; label: string };

export type Preset = {
  label: string;
  kind: "anthropic" | "openai_compatible" | "azure_openai";
  base_url: string | null;
  model: string;
  suggested_models?: ModelOption[];
};

const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none";
const btn = "inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium disabled:opacity-60";

function kindLabel(kind: string) {
  return kind === "anthropic" ? "Anthropic (Claude)" : kind === "azure_openai" ? "Azure OpenAI" : "OpenAI-compatible";
}

function ProviderForm({
  presets,
  initial,
  onDone,
}: {
  presets: Preset[];
  initial: AIProviderRow | null;
  onDone: () => void;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<Preset["kind"]>(initial?.kind ?? "anthropic");
  const [name, setName] = useState(initial?.name ?? "Anthropic (Claude)");
  const [baseUrl, setBaseUrl] = useState(initial?.base_url ?? "");
  const [model, setModel] = useState(initial?.model ?? "claude-haiku-5-5");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // New connection: Claude's suggestions straight away. Editing: the saved
  // model, until "Refresh list" loads everything the key can use.
  const [models, setModels] = useState<ModelOption[]>(() =>
    initial
      ? [{ id: initial.model, label: initial.model }]
      : (presets.find((p) => p.kind === "anthropic")?.suggested_models ?? []),
  );
  const [modelsState, setModelsState] = useState<"idle" | "loading" | "loaded">("idle");
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [typing, setTyping] = useState(initial?.kind === "azure_openai");

  async function loadModels(over?: { kind?: Preset["kind"]; baseUrl?: string; apiKey?: string }) {
    const k = over?.kind ?? kind;
    const url = over?.baseUrl ?? baseUrl;
    const key = over?.apiKey ?? apiKey;
    if (k === "openai_compatible" && !url) return;
    if (k === "azure_openai") {
      // Azure doesn't list deployments to API keys: the admin types the name.
      setTyping(true);
      return;
    }
    setModelsState("loading");
    setModelsError(null);
    const r = await listModelsAction({
      kind: k,
      base_url: k === "openai_compatible" ? url : null,
      api_key: key || null,
      provider_id: key ? null : (initial?.id ?? null),
    });
    setModels(r.models);
    setModelsError(r.error);
    setModelsState("loaded");
    // Keep the chosen model if it's in the list; otherwise pick the first.
    if (r.models.length > 0) {
      setModel((m) => (r.models.some((x) => x.id === m) ? m : r.models[0].id));
      setTyping(false);
    } else {
      setTyping(true);
    }
  }

  function applyPreset(label: string) {
    const p = presets.find((x) => x.label === label);
    if (!p) return;
    setKind(p.kind);
    setName(p.label.replace(" (OpenAI-compatible)", ""));
    setBaseUrl(p.base_url ?? "");
    setModel(p.model);
    setModels(p.suggested_models ?? []);
    setModelsState("idle");
    setModelsError(null);
    setTyping(p.kind === "azure_openai");
    if (apiKey) void loadModels({ kind: p.kind, baseUrl: p.base_url ?? "" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await saveProviderAction(initial?.id ?? null, {
      name,
      kind,
      base_url: kind === "openai_compatible" || kind === "azure_openai" ? baseUrl : null,
      model,
      // Editing: leave blank to keep the saved key.
      ...(apiKey || !initial ? { api_key: apiKey } : {}),
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
    onDone();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3 rounded-lg border border-accent/40 bg-surface p-4">
      <h2 className="text-sm font-semibold">{initial ? `Edit ${initial.name}` : "Add a connection"}</h2>
      {!initial && (
        <label className="flex flex-col gap-1 text-sm">
          Provider
          <select className={input} defaultValue="Anthropic (Claude)" onChange={(e) => applyPreset(e.target.value)}>
            {presets.map((p) => (
              <option key={p.label}>{p.label}</option>
            ))}
          </select>
        </label>
      )}
      <div className="grid grid-cols-1 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
        </label>
      </div>
      {kind === "openai_compatible" && (
        <label className="flex flex-col gap-1 text-sm">
          API address (base URL)
          <input
            className={input}
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            required
            placeholder="https://api.example.com/v1"
          />
          <span className="text-xs text-muted">The address before /chat/completions.</span>
        </label>
      )}
      {kind === "azure_openai" && (
        <label className="flex flex-col gap-1 text-sm">
          Azure endpoint
          <input
            className={input}
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            required
            placeholder="https://your-resource.openai.azure.com"
          />
          <span className="text-xs text-muted">
            In the Azure portal: your Azure OpenAI (or AI Foundry) resource → Keys and Endpoint. Copy the endpoint and Key 1.
          </span>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm">
        API key
        <input
          className={input}
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          onBlur={() => apiKey && void loadModels()}
          placeholder={initial?.has_key ? `Saved (…${initial.key_hint}). Leave blank to keep it.` : "Paste the key from your provider"}
        />
        <span className="text-xs text-muted">Stored encrypted. It&apos;s never shown again, only its last 4 characters.</span>
      </label>
      <div className="flex flex-col gap-1 text-sm">
        <span>{kind === "azure_openai" ? "Deployment name" : "Model"}</span>
        {kind === "azure_openai" && (
          <span className="text-xs text-muted">
            The name you gave the model when you deployed it (Azure AI Foundry → Deployments), e.g. gpt-4o-mini. A small model
            like GPT-4.1-mini or GPT-4o-mini is enough and makes your credits last.
          </span>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          {models.length > 0 && !typing ? (
            <select
              className={input}
              value={model}
              onChange={(e) => {
                if (e.target.value === "__other") {
                  setTyping(true);
                  setModel("");
                } else setModel(e.target.value);
              }}
              aria-label="Model"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
              <option value="__other">Other (type a model name)…</option>
            </select>
          ) : (
            <input
              className={input}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
              aria-label="Model"
              placeholder={
                kind === "azure_openai"
                  ? "e.g. gpt-4o-mini"
                  : modelsState === "loading"
                    ? "Loading models…"
                    : "Paste the key, then load the models (or type a name)"
              }
            />
          )}
          {kind !== "azure_openai" && (
            <button
              type="button"
              onClick={() => loadModels()}
              disabled={modelsState === "loading" || (kind === "openai_compatible" && !baseUrl)}
              className={`${btn} shrink-0 justify-center border border-border`}
            >
              {modelsState === "loading" ? "Loading…" : models.length > 0 ? "Refresh list" : "Load models"}
            </button>
          )}
        </div>
        {modelsError && <span className="text-xs text-red-600">{modelsError}</span>}
        {modelsState === "loaded" && !modelsError && models.length > 0 && (
          <span className="text-xs text-muted">{models.length} models available with this key.</span>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={`${btn} bg-accent text-accent-foreground hover:bg-accent-hover`}>
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onDone} className={`${btn} border border-border`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function AIModelsManager({ providers, presets }: { providers: AIProviderRow[]; presets: Preset[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AIProviderRow | "new" | null>(providers.length === 0 ? "new" : null);
  const [tests, setTests] = useState<Record<string, { ok: boolean; message: string } | "running">>({});
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    const r = await fn();
    if (!r.ok) setError(r.error ?? "Something went wrong.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      {providers.length > 0 && (
        <ul className="flex flex-col gap-3">
          {providers.map((p) => {
            const test = tests[p.id];
            return (
              <li key={p.id} className={`flex flex-col gap-3 rounded-lg border bg-surface p-4 ${p.is_active ? "border-accent" : "border-border"}`}>
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-semibold">
                      {p.name}
                      {p.is_active && (
                        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">Active</span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {kindLabel(p.kind)} · <span className="font-mono">{p.model}</span>
                      {p.base_url && <> · {p.base_url}</>}
                    </p>
                    <p className="text-xs text-muted">{p.has_key ? `Key saved (…${p.key_hint})` : "No API key"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={`${btn} border border-border`}
                      disabled={test === "running"}
                      onClick={async () => {
                        setTests((t) => ({ ...t, [p.id]: "running" }));
                        const r = await testProviderAction(p.id);
                        setTests((t) => ({ ...t, [p.id]: r.ok ? r.data : { ok: false, message: r.error } }));
                      }}
                    >
                      {test === "running" ? "Testing…" : "Test"}
                    </button>
                    <button type="button" className={`${btn} border border-border`} onClick={() => setEditing(p)}>
                      Edit
                    </button>
                    {!p.is_active && (
                      <button
                        type="button"
                        className={`${btn} bg-accent text-accent-foreground hover:bg-accent-hover`}
                        onClick={() => run(() => activateProviderAction(p.id))}
                      >
                        Make active
                      </button>
                    )}
                    <button
                      type="button"
                      className={`${btn} text-red-600 hover:bg-red-500/10`}
                      onClick={() => {
                        if (window.confirm(`Delete the connection "${p.name}"? Its saved key is removed too.`)) {
                          void run(() => deleteProviderAction(p.id));
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {test && test !== "running" && (
                  <p className={`rounded-md px-3 py-2 text-sm ${test.ok ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-700 dark:text-red-400"}`}>
                    {test.message}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {editing ? (
        <ProviderForm
          key={editing === "new" ? "new" : editing.id}
          presets={presets}
          initial={editing === "new" ? null : editing}
          onDone={() => setEditing(null)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className={`${btn} w-fit bg-accent text-accent-foreground hover:bg-accent-hover`}
        >
          Add connection
        </button>
      )}
    </div>
  );
}
