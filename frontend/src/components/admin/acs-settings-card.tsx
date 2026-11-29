"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { disableAcsAction, saveAcsAction, testAcsAction, type AcsInput } from "@/app/admin/mail/smtp/actions";

export type AcsAuthMode = "managed_identity" | "access_key";

export type AcsSettings = {
  source: "admin" | "server" | "none";
  active: { endpoint: string; sender: string; auth_mode: AcsAuthMode } | null;
  admin: {
    endpoint: string;
    sender: string;
    auth_mode: AcsAuthMode;
    has_key: boolean;
    key_hint: string | null;
    is_enabled: boolean;
    complete: boolean;
    updated_at: string | null;
    updated_by: string | null;
  } | null;
  server: { endpoint: string; sender: string } | null;
};

const input =
  "w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none";
const btn = "inline-flex min-h-9 items-center justify-center rounded-md px-3 text-sm font-medium disabled:opacity-60";

function modeLabel(mode: AcsAuthMode) {
  return mode === "access_key" ? "Access key" : "Managed identity";
}

function SourceBadge({ source }: { source: AcsSettings["source"] }) {
  if (source === "none") {
    return <span className="whitespace-nowrap rounded-full bg-border/60 px-2 py-0.5 text-xs font-semibold text-muted">Not set up</span>;
  }
  return (
    <span className="whitespace-nowrap rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
      Active · {source === "admin" ? "Set in admin" : "Set on the server"}
    </span>
  );
}

function formatWhen(iso: string) {
  // Fixed locale and zone so the server render and the browser match (no hydration mismatch).
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
}

function AcsForm({ settings, onDone }: { settings: AcsSettings; onDone: (saved?: { tested: boolean }) => void }) {
  const router = useRouter();
  const saved = settings.admin;
  // Start from the admin values, else what the server uses, else blank.
  const [endpoint, setEndpoint] = useState(saved?.endpoint ?? settings.server?.endpoint ?? "");
  const [sender, setSender] = useState(saved?.sender ?? settings.server?.sender ?? "");
  const [mode, setMode] = useState<AcsAuthMode>(saved?.auth_mode ?? "managed_identity");
  const [accessKey, setAccessKey] = useState("");
  const [testTo, setTestTo] = useState("");
  const [busy, setBusy] = useState<"save" | "test" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState<{ ok: boolean; message: string } | null>(null);

  // A saved key can only be kept for the same resource, and only if it can still be read.
  const savedKeyUsable = Boolean(saved?.has_key && saved.auth_mode === "access_key" && saved.complete);
  const sameResource = Boolean(saved && endpoint.trim().replace(/\/+$/, "").toLowerCase() === saved.endpoint);
  const canKeepKey = savedKeyUsable && sameResource;
  // Values of the last test Azure accepted, to warn before saving untested ones.
  const [testedKey, setTestedKey] = useState<string | null>(null);

  function values(): AcsInput {
    return {
      endpoint: endpoint.trim(),
      sender: sender.trim(),
      auth_mode: mode,
      ...(mode === "access_key" && accessKey.trim() ? { access_key: accessKey.trim() } : {}),
    };
  }

  function fingerprint(v: AcsInput) {
    return JSON.stringify([v.endpoint.toLowerCase(), v.sender.toLowerCase(), v.auth_mode, v.access_key ?? ""]);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const v = values();
    const tested = testedKey === fingerprint(v);
    if (
      !tested &&
      !window.confirm(
        "These settings haven't passed a test yet. Saving switches all site email to them right away, and a wrong endpoint, key or sender stops every email. Save anyway?",
      )
    )
      return;
    setBusy("save");
    setError(null);
    const r = await saveAcsAction(v);
    setBusy(null);
    if (!r.ok) return setError(r.error);
    setAccessKey("");
    router.refresh();
    onDone({ tested });
  }

  async function runTest() {
    if (!testTo.trim()) return setTest({ ok: false, message: "Enter an address to send the test to." });
    setBusy("test");
    setTest(null);
    setError(null);
    const v = values();
    const r = await testAcsAction({ ...v, to_email: testTo.trim() });
    setBusy(null);
    setTest(r.ok ? r.data : { ok: false, message: r.error });
    setTestedKey(r.ok && r.data.ok ? fingerprint(v) : null);
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4 rounded-lg border border-accent/40 bg-surface p-4">
      <h3 className="text-sm font-semibold">{saved ? "Edit Azure settings" : "Set up Azure Communication Services"}</h3>

      <label className="flex flex-col gap-1 text-sm">
        Endpoint
        <input
          className={input}
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
          required
          inputMode="url"
          autoComplete="off"
          placeholder="https://your-resource.india.communication.azure.com"
        />
        <span className="text-xs text-muted">
          Azure portal → your Communication Services resource → Keys → Endpoint.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Sender address
        <input
          className={input}
          type="email"
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          required
          autoComplete="off"
          placeholder="DoNotReply@your-domain.com"
        />
        <span className="text-xs text-muted">
          A MailFrom address on a domain connected to the resource (Email Communication Services → Domains).
        </span>
      </label>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1">Sign in to Azure with</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["managed_identity", "Managed identity (recommended, no key)", "The server's own Azure identity. Nothing secret is stored. Works only on the Azure VM."],
              ["access_key", "Access key", "Key 1 or Key 2 from Keys in the Azure portal. Stored encrypted."],
            ] as const
          ).map(([value, label, help]) => (
            <label
              key={value}
              className={`flex cursor-pointer gap-2 rounded-md border p-3 ${mode === value ? "border-accent bg-accent/5" : "border-border"}`}
            >
              <input
                type="radio"
                name="acs_auth_mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium">{label}</span>
                <span className="text-xs text-muted">{help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "access_key" && (
        <label className="flex flex-col gap-1 text-sm">
          Access key
          <input
            className={input}
            type="password"
            autoComplete="off"
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            required={!canKeepKey}
            placeholder={canKeepKey ? `Saved …${saved?.key_hint} (blank keeps it)` : "Paste Key 1 from the Azure portal"}
          />
          <span className="text-xs text-muted">
            {canKeepKey
              ? "Leave blank to keep the saved key. "
              : savedKeyUsable && !sameResource
                ? "Keys belong to one resource: paste the key for this endpoint. "
                : saved?.has_key && saved.auth_mode === "access_key" && !saved.complete
                  ? "The saved key can't be read any more: paste it again. "
                  : ""}
            Stored encrypted and never shown again, only its last 4 characters.
          </span>
        </label>
      )}
      {mode === "managed_identity" && saved?.has_key && saved.auth_mode === "access_key" && (
        <p className="text-xs text-muted">Saving with managed identity removes the saved access key.</p>
      )}

      <div className="flex flex-col gap-2 rounded-md border border-border p-3">
        <span className="text-sm">Test these settings before saving</span>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className={input}
            type="email"
            value={testTo}
            onChange={(e) => setTestTo(e.target.value)}
            placeholder="Send a test email to you@example.com"
            aria-label="Send the test email to"
          />
          <button
            type="button"
            onClick={runTest}
            disabled={busy !== null}
            className={`${btn} shrink-0 border border-border hover:bg-background`}
          >
            {busy === "test" ? "Testing…" : "Test"}
          </button>
        </div>
        {test && (
          <p
            role="status"
            data-acs-test-result
            className={`break-words rounded-md px-3 py-2 text-sm ${test.ok ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-700 dark:text-red-400"}`}
          >
            {test.message}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="break-words text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy !== null} className={`${btn} bg-accent text-accent-foreground hover:bg-accent-hover`}>
          {busy === "save" ? "Saving…" : "Save and use these settings"}
        </button>
        <button type="button" onClick={() => onDone()} className={`${btn} border border-border`}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function AcsSettingsCard({
  settings,
  replyTo,
  children,
}: {
  settings: AcsSettings;
  replyTo: string | null;
  /** The Notify email (reply-to) form, shown while Azure sends mail. */
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [untestedSave, setUntestedSave] = useState(false);
  const { source, active, admin, server } = settings;
  const adminUnusable = Boolean(admin && admin.is_enabled && !admin.complete);

  async function useServer() {
    const msg = server
      ? "Switch back to the server settings? Your admin settings stay saved but are no longer used."
      : "Turn off the admin settings? No Azure settings are set on the server, so email will go through Gmail or SMTP instead.";
    if (!window.confirm(msg)) return;
    setSwitching(true);
    setError(null);
    const r = await disableAcsAction();
    setSwitching(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
  }

  return (
    <section
      className={`flex min-w-0 flex-col gap-4 rounded-lg border bg-surface p-4 text-sm shadow-sm ${source === "none" ? "border-border" : "border-accent"}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {source === "none" ? "Recommended channel" : "Sending now through"}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-base font-semibold">
            Azure Communication Services <SourceBadge source={source} />
          </p>
        </div>
        {!editing && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={`${btn} ${source === "none" ? "bg-accent text-accent-foreground hover:bg-accent-hover" : "border border-border hover:bg-background"}`}
            >
              {source === "none" && !admin ? "Set up Azure" : "Edit settings"}
            </button>
            {(source === "admin" || adminUnusable) && (
              <button
                type="button"
                onClick={useServer}
                disabled={switching}
                className={`${btn} border border-border hover:bg-background`}
              >
                {switching ? "Switching…" : "Use server settings"}
              </button>
            )}
          </div>
        )}
      </div>

      {active ? (
        <dl className="grid min-w-0 gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted">From</dt>
          <dd className="break-all font-medium">{active.sender}</dd>
          <dt className="text-muted">Endpoint</dt>
          <dd className="break-all font-medium">{active.endpoint}</dd>
          <dt className="text-muted">Signs in with</dt>
          <dd className="font-medium">
            {modeLabel(active.auth_mode)}
            {active.auth_mode === "access_key" && admin?.key_hint && (
              <span className="font-normal text-muted"> (key …{admin.key_hint})</span>
            )}
          </dd>
          <dt className="text-muted">Replies go to</dt>
          <dd className="break-all font-medium">{replyTo || "not set (add a Notify email below)"}</dd>
        </dl>
      ) : (
        <p className="text-muted">
          Not configured, so email goes through Gmail or the SMTP server below. Set it up here with your
          resource&apos;s endpoint and sender address.
        </p>
      )}

      <p className="text-muted">
        {source === "admin" &&
          `Set in admin${admin?.updated_by ? ` by ${admin.updated_by}` : ""}${admin?.updated_at ? ` on ${formatWhen(admin.updated_at)}` : ""}. These override the server's settings${server ? ` (${server.sender})` : ""} until you choose "Use server settings".`}
        {source === "server" &&
          "Set on the server (ACS_EMAIL_ENDPOINT / ACS_EMAIL_SENDER), signing in with the VM's managed identity. To use a different endpoint or sender, choose Edit settings: what you save here takes over."}
        {source === "none" && admin && !admin.is_enabled && "Saved admin settings are switched off. Edit and save them to use them again."}
        {source !== "none" && " The SMTP settings and Gmail connection are not used while Azure is on."}
      </p>
      {source === "server" && admin && !admin.is_enabled && (
        <p className="text-xs text-muted">
          Saved admin settings ({admin.sender}) are switched off. Edit and save them to use them again.
        </p>
      )}

      {adminUnusable && (
        <p role="alert" data-acs-unusable className="rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
          Your saved admin settings can&apos;t be used
          {admin?.auth_mode === "access_key" ? " (the access key can't be read; paste it again and save)" : ""}, so email is
          going through {source === "server" ? "the server's Azure settings" : "Gmail or SMTP"}. Choose Edit settings to fix them.
        </p>
      )}

      {untestedSave && source === "admin" && !editing && (
        <p role="status" data-acs-untested className="rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
          Saved without a test, and all site email now goes through these settings.{" "}
          <button type="button" onClick={() => setEditing(true)} className="font-semibold underline">
            Send a test now
          </button>
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {editing && (
        <AcsForm
          settings={settings}
          onDone={(saved) => {
            setEditing(false);
            if (saved) setUntestedSave(!saved.tested);
          }}
        />
      )}

      {children}
    </section>
  );
}
