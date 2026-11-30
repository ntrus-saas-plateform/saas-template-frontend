import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type KeyValueItem = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
};

export function KeyValueList({
  items,
  columns = 1,
  className,
}: {
  items: KeyValueItem[];
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid gap-x-[var(--space-6)] gap-y-[var(--space-3)]",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="type-label text-[var(--text-muted)]">{item.label}</dt>
          <dd className="mt-0.5 truncate type-sm text-[var(--text-primary)]">
            {item.value ?? (
              <span className="text-[var(--text-muted)]">—</span>
            )}
          </dd>
          {item.hint ? (
            <p className="mt-0.5 type-caption">{item.hint}</p>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
