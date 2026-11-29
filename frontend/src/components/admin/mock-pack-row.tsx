"use client";

import { useState } from "react";

import { updatePackAction } from "@/app/mock-tests/actions";
import type { MockPackAdmin } from "@/lib/mock-tests";

/** One mock-test pack in Admin > Mock Tests: published switch saved on
 * click; price saved on blur/Enter, shown only while Premium is switched off
 * (with Premium on, every pack is "Included in Premium"). */
export function MockPackRow({ pack, children }: { pack: MockPackAdmin; children: React.ReactNode }) {
  const [price, setPrice] = useState(String(Number(pack.price)));
  const [live, setLive] = useState(pack.is_published);
  const [status, setStatus] = useState<string | null>(null);

  async function save(payload: { price?: number; is_published?: boolean }) {
    setStatus("Saving…");
    const result = await updatePackAction(pack.id, payload);
    setStatus(result.ok ? "Saved" : result.error);
  }

  return (
    <tr>
      <td className="px-4 py-3">{children}</td>
      <td className="px-4 py-3 tabular-nums">{pack.exam_count}</td>
      <td className="px-4 py-3 tabular-nums">{pack.question_count}</td>
      <td className="px-4 py-3 tabular-nums">{pack.buyers}</td>
      <td className="px-4 py-3">
        {pack.premium_enabled ? (
          <span className="whitespace-nowrap rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
            Included in Premium
          </span>
        ) : (
          <input
            type="number"
            min={0}
            step={1}
            value={price}
            aria-label={`Price for ${pack.exam_code}`}
            onChange={(e) => setPrice(e.target.value)}
            onBlur={() => Number(price) !== Number(pack.price) && save({ price: Number(price) })}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="w-24 rounded-md border border-border bg-background px-2 py-1.5"
          />
        )}
        {status && <span className="ml-2 text-xs text-muted">{status}</span>}
      </td>
      <td className="px-4 py-3">
        <button
          type="button"
          role="switch"
          aria-checked={live}
          aria-label={`Show ${pack.exam_code} mock tests on the site`}
          onClick={() => {
            setLive(!live);
            void save({ is_published: !live });
          }}
          className={`relative h-6 w-11 rounded-full transition-colors ${live ? "bg-accent" : "bg-border"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${live ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </td>
    </tr>
  );
}
