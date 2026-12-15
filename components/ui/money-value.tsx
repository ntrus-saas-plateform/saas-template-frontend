import { cn } from "@/lib/utils";
import { formatMoney, formatPercent, formatNumber } from "@/lib/design-system/format";

export function MoneyValue({
  amount,
  currency,
  locale,
  className,
  empty = "—",
}: {
  amount: number | null | undefined;
  currency: string;
  locale?: string;
  className?: string;
  empty?: string;
}) {
  const missing = amount == null || Number.isNaN(amount);
  return (
    <span
      className={cn(
        "tabular-nums font-amount",
        missing ? "text-[var(--text-muted)]" : "text-[var(--text-primary)]",
        className,
      )}
      title={missing ? "Aucun montant" : undefined}
    >
      {formatMoney(amount, { currency, locale, empty })}
    </span>
  );
}

export function PercentValue({
  value,
  locale,
  className,
  empty = "—",
}: {
  value: number | null | undefined;
  locale?: string;
  className?: string;
  empty?: string;
}) {
  const missing = value == null || Number.isNaN(value);
  return (
    <span
      className={cn(
        "tabular-nums",
        missing ? "text-[var(--text-muted)]" : "text-[var(--text-primary)]",
        className,
      )}
    >
      {formatPercent(value, { locale, empty })}
    </span>
  );
}

export function NumberValue({
  value,
  locale,
  digits,
  className,
  empty = "—",
}: {
  value: number | null | undefined;
  locale?: string;
  digits?: number;
  className?: string;
  empty?: string;
}) {
  const missing = value == null || Number.isNaN(value);
  return (
    <span
      className={cn(
        "tabular-nums",
        missing ? "text-[var(--text-muted)]" : "text-[var(--text-primary)]",
        className,
      )}
    >
      {formatNumber(value, { locale, digits, empty })}
    </span>
  );
}
