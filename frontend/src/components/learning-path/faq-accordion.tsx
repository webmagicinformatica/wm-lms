"use client";

import { useId, useState, useSyncExternalStore } from "react";

import { LearningPathFaq } from "@/lib/types";

const PHONE_QUERY = "(max-width: 639px)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(PHONE_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** FAQ list: one question open at a time; the first starts open on desktop,
 * all start collapsed on phones (both as in the mockups). */
export function FaqAccordion({ faqs }: { faqs: LearningPathFaq[] }) {
  const isPhone = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
  const [chosen, setOpen] = useState<number | null>(null);
  const open = chosen ?? (isPhone ? -1 : 0);
  const baseId = useId();

  return (
    <div className="flex flex-col gap-2.5">
      {faqs.map((faq, index) => {
        const isOpen = open === index;
        const panelId = `${baseId}-faq-${index}`;
        return (
          <div key={index} className="overflow-hidden rounded-[14px] border border-border bg-surface">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? -1 : index)}
                className="flex min-h-[52px] w-full items-center justify-between gap-3 px-3.5 py-3 text-left text-sm font-semibold text-foreground sm:px-[18px] sm:py-4 sm:text-[15px]"
              >
                {faq.question}
                <span aria-hidden="true" className="text-lg text-muted">
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            <div id={panelId} hidden={!isOpen}>
              <p className="whitespace-pre-line px-3.5 pb-4 text-sm leading-relaxed text-muted sm:px-[18px]">
                {faq.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
