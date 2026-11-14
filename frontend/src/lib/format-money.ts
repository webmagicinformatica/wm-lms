/**
 * Formats a price for display: "₹999", "₹1,499.50", "$20". Decimals are only
 * shown when the amount isn't whole. Accepts the backend's Decimal-as-string
 * values. Falls back to "<CODE> <amount>" for an unknown currency code.
 */
export function formatMoney(
  amount: string | number | null | undefined,
  currency: string | null | undefined = "INR",
): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const value = Number(amount);
  const code = (currency || "INR").toUpperCase();
  if (!Number.isFinite(value)) return `${code} ${amount}`;
  const whole = Number.isInteger(value);
  try {
    return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en", {
      style: "currency",
      currency: code,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${code} ${amount}`;
  }
}
