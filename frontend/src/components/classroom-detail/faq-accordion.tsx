import { ChevronDownIcon } from "@/components/ui/icons";
import { ClassroomFaq } from "@/lib/types";

export function FaqAccordion({ faqs }: { faqs: ClassroomFaq[] }) {
  if (faqs.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-foreground">Frequently asked questions</h2>
      <div className="flex flex-col gap-2.5">
        {faqs.map((faq, i) => (
          <details
            key={i}
            className="group rounded-xl border border-border bg-surface px-5 py-4 shadow-sm"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-foreground marker:content-none">
              {faq.question}
              <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-muted">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
