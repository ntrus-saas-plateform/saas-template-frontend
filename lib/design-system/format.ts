/**
 * Presentation-only financial / metric formatters (UX-02).
 * No conversion, no invented values — missing → explicit placeholder.
 */

export type MoneyFormatOptions = {
  currency: string;
  locale?: string;
  /** When amount is null/undefined */
  empty?: string;
  maximumFractionDigits?: number;
  minimumFractionDigits?: number;
};

export function formatMoney(
  amount: number | null | undefined,
  opts: MoneyFormatOptions,
): string {
  if (amount == null || Number.isNaN(amount)) {
    return opts.empty ?? "—";
  }
  const locale = opts.locale ?? "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: opts.currency,
      maximumFractionDigits: opts.maximumFractionDigits ?? 2,
      minimumFractionDigits: opts.minimumFractionDigits ?? 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${opts.currency}`;
  }
}

export function formatPercent(
  value: number | null | undefined,
  opts?: { locale?: string; empty?: string; digits?: number },
): string {
  if (value == null || Number.isNaN(value)) return opts?.empty ?? "—";
  const locale = opts?.locale ?? "en-US";
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: opts?.digits ?? 1,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(
  value: number | null | undefined,
  opts?: { locale?: string; empty?: string; digits?: number },
): string {
  if (value == null || Number.isNaN(value)) return opts?.empty ?? "—";
  return new Intl.NumberFormat(opts?.locale ?? "en-US", {
    maximumFractionDigits: opts?.digits ?? 0,
  }).format(value);
}

export function formatGrowth(
  value: number | null | undefined,
  opts?: { locale?: string; empty?: string },
): { text: string; direction: "up" | "down" | "flat" | "unknown" } {
  if (value == null || Number.isNaN(value)) {
    return { text: opts?.empty ?? "—", direction: "unknown" };
  }
  const direction =
    value > 0 ? "up" : value < 0 ? "down" : ("flat" as const);
  return {
    text: formatPercent(value, { locale: opts?.locale }),
    direction,
  };
}
