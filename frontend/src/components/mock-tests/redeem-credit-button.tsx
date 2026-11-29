"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { redeemCreditAction } from "@/app/mock-tests/actions";

export function RedeemCreditButton({ packId, credits }: { packId: string; credits: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const result = await redeemCreditAction(packId);
          if (result.ok) router.refresh();
          else {
            setError(result.error);
            setBusy(false);
          }
        }}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-accent bg-accent/10 px-4 text-sm font-semibold text-foreground hover:bg-accent/20 disabled:opacity-70"
      >
        {busy ? "Unlocking…" : `Unlock free with a referral credit (${credits} left)`}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
