"use client";

import { useState, useTransition } from "react";

import { updatePackSettingsAction } from "@/app/admin/mock-tests/actions";
import type { MockPackDetail } from "@/lib/mock-admin";

const field = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";

export function PackSettingsForm({ pack }: { pack: MockPackDetail }) {
  const [price, setPrice] = useState(String(Number(pack.price)));
  const [duration, setDuration] = useState(String(pack.duration_minutes));
  const [pass, setPass] = useState(String(pack.pass_percent));
  const [live, setLive] = useState(pack.is_published);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updatePackSettingsAction(pack.id, {
            // While Premium is on the price is legacy (only used if Premium is switched off).
            ...(pack.premium_enabled ? {} : { price: Number(price) }),
            duration_minutes: Number(duration),
            pass_percent: Number(pass),
            is_published: live,
          });
          setStatus(r.ok ? "Saved" : r.error);
        });
      }}
    >
      {pack.premium_enabled ? (
        <div className="flex flex-col gap-1 text-xs font-medium text-muted">
          Access
          <span className="rounded-md border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold text-foreground">
            Included in Premium
          </span>
        </div>
      ) : (
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Price (₹)
          <input className={field} type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
      )}
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Time per exam (min)
        <input className={field} type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Pass mark (%)
        <input className={field} type="number" min={1} max={100} value={pass} onChange={(e) => setPass(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm">
        <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} />
        Live on the site
      </label>
      <div className="col-span-2 flex items-center gap-3 sm:col-span-4">
        <button type="submit" disabled={pending} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50">
          {pending ? "Saving…" : "Save settings"}
        </button>
        {status && <span className="text-xs text-muted" role="status">{status}</span>}
      </div>
      {pack.premium_enabled && (
        <p className="col-span-2 text-xs text-muted sm:col-span-4">
          Mock tests are part of Premium Career, so they aren&apos;t sold one by one. Everyone signed in gets the free
          15-question readiness check. If Premium is switched off in Site features, the pack is sold again at its old
          price.
        </p>
      )}
    </form>
  );
}
