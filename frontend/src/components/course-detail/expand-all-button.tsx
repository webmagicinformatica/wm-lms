"use client";

/**
 * Curriculum sections are native <details> (server-rendered, no JS needed
 * for the core per-section toggle -- lesson titles stay crawlable/visible
 * without JS). This button is a pure progressive enhancement on top,
 * driving the DOM directly rather than needing React state.
 */
export function ExpandAllButton() {
  function setAll(open: boolean) {
    document
      .querySelectorAll<HTMLDetailsElement>("details[data-curriculum-section]")
      .forEach((el) => {
        el.open = open;
      });
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => setAll(true)}
        className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface"
      >
        Expand all
      </button>
      <button
        type="button"
        onClick={() => setAll(false)}
        className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface"
      >
        Collapse all
      </button>
    </div>
  );
}
