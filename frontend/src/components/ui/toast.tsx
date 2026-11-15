"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { CheckCircleIcon, CloseIcon, InfoIcon, XCircleIcon } from "@/components/ui/icons";
import type { ActionResult, BulkActionResult } from "@/lib/action-result";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; kind: ToastKind; message: string };

export type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  /** Shows the result's error, or `successMessage` on success. Returns result.ok. */
  fromResult: <T>(result: ActionResult<T>, successMessage?: string) => result is { ok: true; data: T };
  /** "Published 3 courses." / "Published: 2 succeeded, 1 failed." */
  fromBulk: (result: BulkActionResult, verb: string, noun: string) => void;
};

const DURATION_MS: Record<ToastKind, number> = { success: 4000, info: 5000, error: 8000 };
const MAX_VISIBLE = 4;

const ToastContext = createContext<ToastApi | null>(null);

const NOOP_API: ToastApi = {
  success: () => {},
  error: () => {},
  info: () => {},
  fromResult: <T,>(result: ActionResult<T>): result is { ok: true; data: T } => result.ok,
  fromBulk: () => {},
};

/** Access the toast queue. Outside a ToastProvider it degrades to no-ops. */
export function useToast(): ToastApi {
  return useContext(ToastContext) ?? NOOP_API;
}

const KIND_STYLES: Record<ToastKind, string> = {
  success: "border-l-green-600 dark:border-l-green-400",
  error: "border-l-red-600 dark:border-l-red-400",
  info: "border-l-accent",
};

const KIND_ICON_STYLES: Record<ToastKind, string> = {
  success: "text-green-700 dark:text-green-400",
  error: "text-red-700 dark:text-red-400",
  info: "text-muted",
};

function ToastIcon({ kind }: { kind: ToastKind }) {
  const className = `mt-0.5 h-4 w-4 shrink-0 ${KIND_ICON_STYLES[kind]}`;
  if (kind === "success") return <CheckCircleIcon className={className} />;
  if (kind === "error") return <XCircleIcon className={className} />;
  return <InfoIcon className={className} />;
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  return (
    <div
      className={`pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border border-l-4 border-border bg-surface p-3 text-sm text-foreground shadow-lg ${KIND_STYLES[toast.kind]}`}
    >
      <ToastIcon kind={toast.kind} />
      <p className="min-w-0 flex-1 break-words">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="-m-1 rounded p-1 text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
      >
        <CloseIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/**
 * Lightweight toast queue for admin actions: a context plus two live regions
 * (polite for success/info, assertive for errors) that are always mounted, so
 * screen readers announce each message as it's inserted.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev, { id, kind, message }].slice(-MAX_VISIBLE));
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), DURATION_MS[kind]),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message),
      info: (message) => push("info", message),
      fromResult: <T,>(result: ActionResult<T>, successMessage?: string): result is { ok: true; data: T } => {
        if (!result.ok) {
          push("error", result.error);
          return false;
        }
        if (successMessage) push("success", successMessage);
        return true;
      },
      fromBulk: (result, verb, noun) => {
        const plural = result.succeeded === 1 ? noun : `${noun}s`;
        if (result.failed > 0) {
          push("error", `${verb}: ${result.succeeded} succeeded, ${result.failed} failed.`);
        } else {
          push("success", `${verb} ${result.succeeded} ${plural}.`);
        }
      },
    }),
    [push],
  );

  const polite = toasts.filter((t) => t.kind !== "error");
  const assertive = toasts.filter((t) => t.kind === "error");

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96">
        <div role="alert" aria-live="assertive" className="flex flex-col gap-2">
          {assertive.map((toast) => (
            <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </div>
        <div role="status" aria-live="polite" className="flex flex-col gap-2">
          {polite.map((toast) => (
            <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}
