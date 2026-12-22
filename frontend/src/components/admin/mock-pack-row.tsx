"use client";

import { useState } from "react";

import { updatePackAction } from "@/app/mock-tests/actions";
import type { MockPackAdmin } from "@/lib/mock-tests";

/** One mock-test pack in Admin > Mock Tests: published switch saved on
 * click; price saved on blur/Enter. With Premium on, every pack is included in
 * Premium and the "Sold alone" switch decides whether it can also be bought on
 * its own at that price (MT-01). */
export function MockPackRow({ pack, children }: { pack: MockPackAdmin; children: React.ReactNode }) {
  const [price, setPrice] = useState(String(Number(pack.price)));
  const [live, setLive] = useState(pack.is_published);
  const [alone, setAlone] = useState(pack.sold_separately);
  const [status, setStatus] = useState<string | null>(null);

  async function save(payload: { price?: number; is_published?: boolean; sold_separately?: boolean }) {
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
        {(
          <input
            type="number"
            min={0}
            step={1}
            value={price}
            aria-label={`Price for ${pack.exam_code}`}
            onChange={(e) => setPrice(e.target.value)}
            onBlur={() => price.trim() !== "" && Number(price) !== Number(pack.price) && save({ price: Number(price) })}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="w-24 rounded-md border border-border bg-background px-2 py-1.5"
          />
        )}
        {status && <span className="ml-2 text-xs text-muted">{status}</span>}
      </td>
      {pack.premium_enabled && (
        <td className="px-4 py-3">
          <Switch
            on={alone}
            label={`Sell ${pack.exam_code} on its own, next to Premium`}
            onClick={() => {
              setAlone(!alone);
              void save({ sold_separately: !alone });
            }}
          />
        </td>
      )}
      <td className="px-4 py-3">
        <Switch
          on={live}
          label={`Show ${pack.exam_code} mock tests on the site`}
          onClick={() => {
            setLive(!live);
            void save({ is_published: !live });
          }}
        />
      </td>
    </tr>
  );
}

function Switch({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-6 w-11 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${on ? "bg-accent" : "bg-border"}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
