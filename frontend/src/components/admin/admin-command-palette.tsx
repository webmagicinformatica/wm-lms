"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { ADMIN_PAGE_INDEX, visibleNavGroups, type AdminPageEntry } from "@/components/admin/admin-nav";
import { BookOpenIcon, CartIcon, LayersIcon, SearchIcon, UserIcon } from "@/components/ui/icons";
import type { AdminSearchResult } from "@/lib/types";

const MIN_REMOTE_QUERY = 2;
const DEBOUNCE_MS = 200;
const MAX_PAGE_MATCHES = 8;

type Option =
  | { kind: "page"; key: string; title: string; subtitle: string; href: string }
  | { kind: AdminSearchResult["kind"]; key: string; title: string; subtitle: string; href: string };

const GROUP_LABELS: Record<Option["kind"], string> = {
  page: "Pages",
  user: "Users",
  order: "Orders",
  course: "Courses",
};

function OptionIcon({ kind }: { kind: Option["kind"] }) {
  const className = "h-4 w-4 shrink-0 text-muted";
  if (kind === "user") return <UserIcon className={className} />;
  if (kind === "order") return <CartIcon className={className} />;
  if (kind === "course") return <BookOpenIcon className={className} />;
  return <LayersIcon className={className} />;
}

function pageOption(entry: AdminPageEntry): Option {
  return { kind: "page", key: `page:${entry.href}`, title: entry.label, subtitle: entry.section, href: entry.href };
}

/** Pages for the switched-on areas: the sidebar items when nothing is typed, every page otherwise. */
function pagesFor(liveTraining: boolean) {
  const visible = (entry: AdminPageEntry) => entry.requires !== "live_training" || liveTraining;
  return {
    defaults: visibleNavGroups(liveTraining).flatMap((group) =>
      group.items.map((item) => ({ label: item.label, href: item.href, section: group.label })),
    ),
    all: ADMIN_PAGE_INDEX.filter(visible),
  };
}

const subscribeNoop = () => () => {};

/** "⌘K" on Apple platforms, "Ctrl K" elsewhere (and during SSR). */
function useShortcutLabel(): string {
  return useSyncExternalStore(
    subscribeNoop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => "Ctrl K",
  );
}

type RemoteState = { query: string; results: AdminSearchResult[]; failed: boolean };

/**
 * Admin-wide command palette: jump to any admin page by name, or find a
 * user, order or course via /api/admin/search. Opens from the header button
 * or Cmd/Ctrl+K; a modal <dialog> with an ARIA combobox + listbox inside.
 */
export function AdminCommandPalette({ liveTraining = true }: { liveTraining?: boolean }) {
  const router = useRouter();
  const pages = useMemo(() => pagesFor(liveTraining), [liveTraining]);
  const pathname = usePathname();
  const shortcut = useShortcutLabel();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [remote, setRemote] = useState<RemoteState>({ query: "", results: [], failed: false });

  // Close and clear whenever the route changes (e.g. after picking a result,
  // or the browser back button while it's open).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const trimmed = query.trim();
  const wantsRemote = trimmed.length >= MIN_REMOTE_QUERY;

  useEffect(() => {
    if (!wantsRemote) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/admin/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`search failed: ${response.status}`);
        const body = (await response.json()) as { results?: AdminSearchResult[] };
        setRemote({ query: trimmed, results: body.results ?? [], failed: false });
      } catch {
        if (!controller.signal.aborted) setRemote({ query: trimmed, results: [], failed: true });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, wantsRemote]);

  const remoteIsCurrent = wantsRemote && remote.query === trimmed;
  const loading = wantsRemote && !remoteIsCurrent;

  const options = useMemo<Option[]>(() => {
    const q = trimmed.toLowerCase();
    const matches = q
      ? pages.all
          .filter((entry) => entry.label.toLowerCase().includes(q) || entry.section.toLowerCase().includes(q))
          .slice(0, MAX_PAGE_MATCHES)
      : pages.defaults;
    const records: Option[] = remoteIsCurrent
      ? remote.results.map((r) => ({ kind: r.kind, key: `${r.kind}:${r.id}`, title: r.title, subtitle: r.subtitle, href: r.href }))
      : [];
    return [...matches.map(pageOption), ...records];
  }, [trimmed, remoteIsCurrent, remote.results, pages]);

  const clampedActive = options.length === 0 ? -1 : Math.min(activeIndex, options.length - 1);
  const activeOption = clampedActive >= 0 ? options[clampedActive] : undefined;
  const optionId = (option: Option) => `${baseId}-opt-${option.key}`;

  useEffect(() => {
    if (!activeOption) return;
    document.getElementById(optionId(activeOption))?.scrollIntoView({ block: "nearest" });
    // optionId is derived from baseId, which is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOption?.key]);

  function close() {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }

  function choose(option: Option) {
    close();
    router.push(option.href);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (options.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((clampedActive + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((clampedActive - 1 + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      choose(activeOption);
    }
  }

  const groups = (Object.keys(GROUP_LABELS) as Option["kind"][])
    .map((kind) => ({ kind, items: options.filter((o) => o.kind === kind) }))
    .filter((group) => group.items.length > 0);

  let status = "";
  if (loading) status = "Searching…";
  else if (remoteIsCurrent && remote.failed) status = "Couldn't search records. Pages are still listed.";
  else if (trimmed && options.length === 0) status = `No results for “${trimmed}”.`;
  else if (trimmed && !wantsRemote) status = "Type at least 2 characters to search users, orders and courses.";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        className="flex h-10 w-full max-w-md min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <SearchIcon className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left">Search users, orders, courses, settings…</span>
        <kbd className="hidden shrink-0 rounded-md border border-border px-1.5 py-0.5 font-sans text-xs sm:inline">
          {shortcut}
        </kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Search admin"
        onClose={close}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="mx-auto mt-[10vh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/50"
      >
        <div className="flex max-h-[70vh] flex-col">
          <div className="flex items-center gap-2 border-b border-border px-4">
            <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label="Search admin pages, users, orders and courses"
              aria-expanded={options.length > 0}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={activeOption ? optionId(activeOption) : undefined}
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Search users, orders, courses, settings…"
              className="h-14 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted"
            />
            <kbd className="hidden rounded-md border border-border px-1.5 py-0.5 font-sans text-xs text-muted sm:inline">
              Esc
            </kbd>
          </div>

          <div id={listboxId} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto p-2">
            {groups.map((group) => (
              <div key={group.kind} role="group" aria-labelledby={`${baseId}-group-${group.kind}`}>
                <div
                  id={`${baseId}-group-${group.kind}`}
                  role="presentation"
                  className="px-2 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted"
                >
                  {GROUP_LABELS[group.kind]}
                </div>
                {group.items.map((option) => {
                  const isActive = option.key === activeOption?.key;
                  return (
                    <div
                      key={option.key}
                      id={optionId(option)}
                      role="option"
                      aria-selected={isActive}
                      onClick={() => choose(option)}
                      onMouseMove={() => {
                        const index = options.indexOf(option);
                        if (index !== clampedActive) setActiveIndex(index);
                      }}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm ${
                        isActive ? "bg-accent/15 text-foreground" : "text-foreground"
                      }`}
                    >
                      <OptionIcon kind={option.kind} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">{option.title}</span>
                        <span className="truncate text-xs text-muted">{option.subtitle}</span>
                      </span>
                      {isActive && (
                        <span aria-hidden="true" className="shrink-0 text-xs text-muted">
                          ↵
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <p role="status" aria-live="polite" className="border-t border-border px-4 py-2 text-xs text-muted empty:hidden">
            {status}
          </p>
        </div>
      </dialog>
    </>
  );
}
