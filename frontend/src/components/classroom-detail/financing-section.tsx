import { TagIcon } from "@/components/ui/icons";
import { Tool } from "@/lib/types";
import { formatMoney } from "@/lib/format-money";

export function FinancingSection({
  price,
  currency,
  financingNote,
  installmentAmount,
  installmentMonths,
  financingPartners,
}: {
  price: string;
  currency: string;
  financingNote: string | null;
  installmentAmount: string | null;
  installmentMonths: number | null;
  financingPartners: Tool[];
}) {
  const isFree = Number(price) === 0;
  const hasInstallmentPlan = !!installmentAmount && !!installmentMonths;
  // Only worth its own section when there's financing-specific content beyond
  // the price already shown in the sticky sidebar -- otherwise this would
  // just be a redundant repeat of the price.
  if (isFree || (!hasInstallmentPlan && !financingNote && financingPartners.length === 0)) return null;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
        <TagIcon className="h-5 w-5 text-accent" />
        Financing
      </h2>
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-3xl font-bold tracking-tight text-foreground">
          {formatMoney(price, currency)}
        </span>
        {hasInstallmentPlan && (
          <span className="text-sm text-muted">
            or {formatMoney(installmentAmount, currency)}/month for {installmentMonths} months
          </span>
        )}
      </div>
      {financingNote && <p className="text-sm leading-relaxed text-muted">{financingNote}</p>}
      {financingPartners.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 border-t border-border pt-4">
          {financingPartners.map((company) =>
            company.icon_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={company.id}
                src={company.icon_url}
                alt={company.name}
                title={company.name}
                className="h-6 w-auto object-contain"
              />
            ) : (
              <span key={company.id} className="text-xs font-medium text-muted">
                {company.name}
              </span>
            ),
          )}
        </div>
      )}
    </section>
  );
}
