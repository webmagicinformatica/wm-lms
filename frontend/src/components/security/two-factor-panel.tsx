"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  disableTwoFactorAction,
  enableTwoFactorAction,
  regenerateBackupCodesAction,
  startTwoFactorSetupAction,
  type TwoFactorSetup,
} from "@/app/actions/security";
import { CheckCircleIcon, DownloadIcon, ShieldCheckIcon } from "@/components/ui/icons";

export type TwoFactorStatus = {
  available: boolean;
  enabled: boolean;
  enabled_at: string | null;
  backup_codes_left: number;
  can_disable: boolean;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
const primary = `inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50 ${focusRing}`;
const ghost = `inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-background disabled:opacity-50 ${focusRing}`;
const codeInput =
  "min-h-11 w-full max-w-[12rem] rounded-lg border border-border bg-background px-3 text-center font-mono text-lg tracking-[0.3em] text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40";

type Mode = "idle" | "setup" | "codes" | "confirm-regenerate" | "confirm-replace" | "confirm-disable";

function formatDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** A 6-digit code field + submit, used for every step that needs one. */
function CodeForm({
  label,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
  allowBackup = false,
}: {
  label: string;
  submitLabel: string;
  pending: boolean;
  onSubmit: (code: string) => void;
  onCancel?: () => void;
  allowBackup?: boolean;
}) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const code = String(new FormData(e.currentTarget).get("code") ?? "").trim();
        if (code) onSubmit(code);
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        {label}
        <input
          name="code"
          inputMode={allowBackup ? "text" : "numeric"}
          autoComplete="one-time-code"
          maxLength={allowBackup ? 20 : 7}
          placeholder="123456"
          required
          autoFocus
          className={codeInput}
        />
        {allowBackup && <span className="text-xs font-normal text-muted">Or one of your backup codes.</span>}
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={primary}>
          {pending ? "Checking..." : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={ghost}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const text = `WebMagic Informatica backup codes (each works once)\n\n${codes.join("\n")}\n`;

  return (
    <div className="flex flex-col gap-4">
      <div role="status" className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
        <span aria-hidden className="mt-0.5">⚠</span>
        <span>
          Save these 10 backup codes somewhere safe now (a password manager is ideal). They are shown only once. Each
          code signs you in once if you lose your phone.
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-background p-4 font-mono text-sm sm:grid-cols-2" aria-label="Backup codes">
        {codes.map((c) => (
          <li key={c} className="text-center tracking-wider text-foreground">
            {c}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={ghost}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy codes"}
        </button>
        <a
          className={`${ghost} gap-1.5`}
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}
          download="webmagic-backup-codes.txt"
        >
          <DownloadIcon className="h-4 w-4" /> Download .txt
        </a>
      </div>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
        I&apos;ve saved my backup codes
      </label>
      <button type="button" className={`${primary} w-fit`} disabled={!saved} onClick={onDone}>
        Done
      </button>
    </div>
  );
}

function SetupSteps({ setup, pending, onConfirm, onCancel }: { setup: TwoFactorSetup; pending: boolean; onConfirm: (code: string) => void; onCancel: () => void }) {
  const pad = 4;
  const view = setup.qr_size + pad * 2;
  const grouped = setup.secret.match(/.{1,4}/g)?.join(" ") ?? setup.secret;
  return (
    <div className="flex flex-col gap-5">
      <ol className="flex flex-col gap-5">
        <li className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-foreground">1. Scan this QR code with your authenticator app</p>
          <p className="text-sm text-muted">
            Google Authenticator, Microsoft Authenticator, 1Password, Authy or any app that supports &ldquo;TOTP&rdquo;.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <svg
              role="img"
              aria-label="QR code for your authenticator app"
              viewBox={`-${pad} -${pad} ${view} ${view}`}
              shapeRendering="crispEdges"
              className="h-48 w-48 shrink-0 rounded-lg border border-border"
            >
              {/* Always dark on white, in both themes, so every phone camera reads it. */}
              <rect x={-pad} y={-pad} width={view} height={view} fill="#ffffff" />
              <path d={setup.qr_path} fill="#000000" />
            </svg>
            <div className="flex min-w-0 flex-col gap-1 text-sm">
              <span className="text-muted">Can&apos;t scan? Enter this key in the app instead:</span>
              <code className="break-all rounded-md bg-background px-2 py-1 font-mono text-sm text-foreground">{grouped}</code>
              <span className="text-xs text-muted">Time-based, 6 digits, account: WebMagic Informatica.</span>
              <a href={setup.otpauth_uri} className="w-fit text-xs font-medium text-accent hover:underline sm:hidden">
                Open in an authenticator app on this phone
              </a>
            </div>
          </div>
        </li>
        <li className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-foreground">2. Enter the 6-digit code the app shows</p>
          <CodeForm label="Code from the app" submitLabel="Turn on two-step sign-in" pending={pending} onSubmit={onConfirm} onCancel={onCancel} />
        </li>
      </ol>
    </div>
  );
}

/**
 * Security → Two-step sign-in (P6-07): set up with a QR code, confirm with
 * a code, save 10 backup codes (shown once), later regenerate codes or move
 * to a new phone. Instructors may switch it off with a code; admins can't.
 */
export function TwoFactorPanel({ status }: { status: TwoFactorStatus }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("idle");
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setMode("idle");
    setSetup(null);
    setError(null);
  }

  function begin(code?: string) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await startTwoFactorSetupAction(code);
      if (!result.ok) return setError(result.error);
      setSetup(result.data);
      setMode("setup");
    });
  }

  function confirm(code: string) {
    setError(null);
    startTransition(async () => {
      const result = await enableTwoFactorAction(code);
      if (!result.ok) return setError(result.error);
      setCodes(result.data);
      setSetup(null);
      setMode("codes");
    });
  }

  function regenerate(code: string) {
    setError(null);
    startTransition(async () => {
      const result = await regenerateBackupCodesAction(code);
      if (!result.ok) return setError(result.error);
      setCodes(result.data);
      setMode("codes");
    });
  }

  function disable(code: string) {
    setError(null);
    startTransition(async () => {
      const result = await disableTwoFactorAction(code);
      if (!result.ok) return setError(result.error);
      reset();
      setNotice("Two-step sign-in is off.");
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="two-factor-heading" className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
            <ShieldCheckIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="two-factor-heading" className="text-lg font-semibold text-foreground">
              Two-step sign-in
            </h2>
            <p className="text-sm text-muted">
              After your password (or Google), you also enter a code from an app on your phone.
            </p>
          </div>
        </div>
        {status.enabled ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircleIcon className="h-3.5 w-3.5" /> On
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
            Off
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-foreground">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm text-foreground">
          {notice}
        </p>
      )}

      {mode === "codes" && (
        <BackupCodes
          codes={codes}
          onDone={() => {
            setCodes([]);
            setMode("idle");
            setNotice("Two-step sign-in is on. You'll be asked for a code each time you sign in.");
            router.refresh();
          }}
        />
      )}

      {mode === "setup" && setup && <SetupSteps setup={setup} pending={pending} onConfirm={confirm} onCancel={reset} />}

      {mode === "idle" && !status.enabled && (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-1.5 text-sm text-foreground">
            <li>• Takes about two minutes. You&apos;ll need your phone.</li>
            <li>• You get 10 backup codes in case you lose the phone.</li>
            <li>• Other browsers signed in to your account will need to sign in again.</li>
          </ul>
          <button type="button" className={`${primary} w-fit`} disabled={pending} onClick={() => begin()}>
            {pending ? "Preparing..." : "Set up two-step sign-in"}
          </button>
        </div>
      )}

      {mode === "idle" && status.enabled && (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-background p-3">
              <dt className="text-muted">Turned on</dt>
              <dd className="font-semibold text-foreground">{formatDate(status.enabled_at)}</dd>
            </div>
            <div className="rounded-xl bg-background p-3">
              <dt className="text-muted">Backup codes left</dt>
              <dd className={`font-semibold ${status.backup_codes_left <= 2 ? "text-amber-700 dark:text-amber-400" : "text-foreground"}`}>
                {status.backup_codes_left} of 10
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={ghost} onClick={() => { setNotice(null); setMode("confirm-regenerate"); }}>
              New backup codes
            </button>
            <button type="button" className={ghost} onClick={() => { setNotice(null); setMode("confirm-replace"); }}>
              Move to a new phone
            </button>
            {status.can_disable && (
              <button
                type="button"
                className={`${ghost} border-danger/40 text-danger hover:bg-danger/10`}
                onClick={() => { setNotice(null); setMode("confirm-disable"); }}
              >
                Turn off
              </button>
            )}
          </div>
          {!status.can_disable && (
            <p className="text-xs text-muted">
              Admins keep two-step sign-in on. Lost your phone and your backup codes? Another admin can reset it from
              Admin → Users.
            </p>
          )}
        </div>
      )}

      {mode === "confirm-regenerate" && (
        <CodeForm
          label="Enter a code from your authenticator app to get 10 new backup codes (the old ones stop working)"
          submitLabel="Get new codes"
          pending={pending}
          onSubmit={regenerate}
          onCancel={reset}
        />
      )}
      {mode === "confirm-replace" && (
        <CodeForm
          label="Enter a code from your current app (or a backup code), then scan a new QR code with the new phone"
          submitLabel="Continue"
          pending={pending}
          onSubmit={(code) => begin(code)}
          onCancel={reset}
          allowBackup
        />
      )}
      {mode === "confirm-disable" && (
        <CodeForm
          label="Enter a code from your app (or a backup code) to turn two-step sign-in off"
          submitLabel="Turn off"
          pending={pending}
          onSubmit={disable}
          onCancel={reset}
          allowBackup
        />
      )}
    </section>
  );
}
