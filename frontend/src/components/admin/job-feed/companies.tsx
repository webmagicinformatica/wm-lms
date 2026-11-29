"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  addSourceAction,
  deleteSourceAction,
  detectBoardAction,
  updateSourceAction,
} from "@/app/admin/job-feed/actions";
import { ATS_LABELS, type FeedSource } from "@/lib/job-feed";
import { RunFeedButton } from "@/components/admin/job-feed/run-feed-button";

type Found = { ats: string; board_token: string; total: number; india: number };

const input = "min-h-10 w-full rounded-md border border-border bg-background px-3 text-sm";

function AddCompany() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [ats, setAts] = useState("greenhouse");
  const [token, setToken] = useState("");
  const [logo, setLogo] = useState("");
  const [found, setFound] = useState<Found[] | null>(null);
  const [busy, setBusy] = useState<"" | "detect" | "add">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function detect() {
    if (name.trim().length < 2) return;
    setBusy("detect");
    setMsg(null);
    const r = await detectBoardAction(name.trim());
    setBusy("");
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setFound(r.data);
    if (r.data[0]) {
      setAts(r.data[0].ats);
      setToken(r.data[0].board_token);
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy("add");
    setMsg(null);
    const r = await addSourceAction({ company_name: name.trim(), ats, board_token: token.trim(), logo_url: logo.trim() });
    setBusy("");
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setMsg({ ok: true, text: `${r.data.company_name} added (${r.data.last_total} open roles on the board). It's included from the next fetch.` });
    setName("");
    setToken("");
    setLogo("");
    setFound(null);
    router.refresh();
  }

  return (
    <form onSubmit={add} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <h2 className="font-semibold">Add a company</h2>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="src-name" className="text-sm font-medium">Company name</label>
          <input id="src-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={255} className={input} />
        </div>
        <button
          type="button"
          onClick={detect}
          disabled={busy !== "" || name.trim().length < 2}
          className="self-end rounded-md border border-border px-3 py-2 text-sm hover:border-accent/60 disabled:opacity-50"
        >
          {busy === "detect" ? "Looking…" : "Find board"}
        </button>
      </div>
      {found && (
        <div className="text-sm">
          {found.length === 0 ? (
            <p className="text-muted">No public board found under that name. Copy it from the company&apos;s careers page instead.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {found.map((f) => (
                <li key={`${f.ats}/${f.board_token}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setAts(f.ats);
                      setToken(f.board_token);
                    }}
                    className={`rounded-md border px-2 py-1 text-left ${ats === f.ats && token === f.board_token ? "border-accent bg-accent/10" : "border-border"}`}
                  >
                    {ATS_LABELS[f.ats]} · <code>{f.board_token}</code> · {f.total} roles, {f.india} in India
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="src-ats" className="text-sm font-medium">Job board</label>
          <select id="src-ats" value={ats} onChange={(e) => setAts(e.target.value)} className={input}>
            {Object.entries(ATS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="src-token" className="text-sm font-medium">Board name</label>
          <input id="src-token" value={token} onChange={(e) => setToken(e.target.value)} required maxLength={255} className={input} />
        </div>
        <div>
          <label htmlFor="src-logo" className="text-sm font-medium">Logo URL <span className="text-muted">(optional)</span></label>
          <input id="src-logo" type="url" value={logo} onChange={(e) => setLogo(e.target.value)} maxLength={1024} className={input} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy !== "" || !name.trim() || !token.trim()}
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
        >
          {busy === "add" ? "Checking the board…" : "Add company"}
        </button>
        {msg && (
          <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"}`}>
            {msg.text}
          </p>
        )}
      </div>
    </form>
  );
}

function SourceRow({ s }: { s: FeedSource }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function patch(p: Parameters<typeof updateSourceAction>[1]) {
    setBusy(true);
    const r = await updateSourceAction(s.id, p);
    setBusy(false);
    if (!r.ok) setErr(r.error);
    else router.refresh();
  }

  async function remove() {
    if (!confirm(`Remove ${s.company_name}? Its unpublished roles are deleted; jobs already published stay.`)) return;
    setBusy(true);
    const r = await deleteSourceAction(s.id);
    setBusy(false);
    if (!r.ok) setErr(r.error);
    else router.refresh();
  }

  return (
    <li className={`flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between ${s.is_active ? "" : "opacity-70"}`}>
      <div className="min-w-0">
        <p className="font-semibold">
          {s.company_name}{" "}
          {!s.is_active && <span className="ml-1 rounded-full bg-background px-2 py-0.5 text-xs font-normal text-muted">Paused</span>}
        </p>
        <p className="text-sm text-muted">
          <a href={s.board_url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
            {ATS_LABELS[s.ats] ?? s.ats} · {s.board_token} ↗
          </a>
          {" · "}
          {s.last_fetched_at
            ? `${s.last_total} roles, ${s.last_matched} matched`
            : "not fetched yet"}
          {" · "}
          <Link href={`/admin/job-feed?status=pending`} className="hover:text-foreground">{s.pending} waiting</Link>
          {" · "}
          {s.published} published
        </p>
        {s.last_error && <p className="text-xs text-amber-700 dark:text-amber-300">{s.last_error}</p>}
        {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <RunFeedButton sourceId={s.id} label="Fetch this one" />
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ is_active: !s.is_active })}
          className="rounded-md border border-border px-3 py-2 text-sm hover:border-accent/60 disabled:opacity-50"
        >
          {s.is_active ? "Pause" : "Resume"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={remove}
          className="rounded-md border border-border px-3 py-2 text-sm hover:border-red-500/60 disabled:opacity-50"
        >
          Remove
        </button>
      </div>
    </li>
  );
}

export function JobFeedCompanies({ sources }: { sources: FeedSource[] }) {
  return (
    <div className="flex flex-col gap-4">
      <AddCompany />
      <p className="text-sm text-muted">{sources.length} companies · {sources.filter((s) => s.is_active).length} active</p>
      <ul className="flex flex-col gap-3">
        {sources.map((s) => <SourceRow key={s.id} s={s} />)}
      </ul>
    </div>
  );
}
