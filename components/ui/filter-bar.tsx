"use client";

import type { ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FilterChip = {
  id: string;
  label: string;
  onRemove?: () => void;
};

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "Rechercher…",
  searchAriaLabel,
  chips = [],
  onClearAll,
  actions,
  className,
}: {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Accessible name; defaults to searchPlaceholder */
  searchAriaLabel?: string;
  chips?: FilterChip[];
  onClearAll?: () => void;
  actions?: ReactNode;
  className?: string;
}) {
  const searchLabel = searchAriaLabel ?? searchPlaceholder;
  return (
    <div
      className={cn(
        "flex flex-col gap-[var(--space-3)] sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-2)]">
        {onSearchChange ? (
          <label className="relative block max-w-md">
            <span className="sr-only">{searchLabel}</span>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden
            />
            <input
              value={search ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchLabel}
              className="h-[var(--control-height)] w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-surface)] pl-8 pr-3 type-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            />
          </label>
        ) : null}
        {chips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {chips.map((chip) => (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 rounded-[var(--radius-full)] bg-[var(--surface-muted)] px-2 py-0.5 type-xs text-[var(--text-secondary)]"
              >
                {chip.label}
                {chip.onRemove ? (
                  <button
                    type="button"
                    className="rounded-full p-0.5 hover:bg-[var(--border)]"
                    aria-label={`Retirer le filtre ${chip.label}`}
                    onClick={chip.onRemove}
                  >
                    <X className="size-3" />
                  </button>
                ) : null}
              </span>
            ))}
            {onClearAll ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={onClearAll}
              >
                Effacer les filtres
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-[var(--space-2)]">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
