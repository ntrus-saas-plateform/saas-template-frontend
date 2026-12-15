"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shell/page-header";

export type DataTableColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
  /** Prefer for monetary / metric columns */
  numeric?: boolean;
};

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  density?: "comfortable" | "compact";
  stickyHeader?: boolean;
  selectedKeys?: Set<string>;
  onToggleRow?: (key: string) => void;
  className?: string;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  error,
  emptyTitle = "Aucun résultat",
  emptyDescription = "Rien ne correspond aux filtres actuels.",
  density = "comfortable",
  stickyHeader,
  selectedKeys,
  onToggleRow,
  className,
}: DataTableProps<T>) {
  if (error) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-md)] border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-[var(--space-4)] type-sm text-[var(--danger)]"
      >
        {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Chargement du tableau">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <EmptyState title={emptyTitle} description={emptyDescription} />
    );
  }

  const pad =
    density === "compact"
      ? "px-[var(--space-3)] py-[var(--space-2)]"
      : "px-[var(--space-4)] py-[var(--space-3)]";

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]",
        className,
      )}
    >
      <table className="w-full min-w-[36rem] border-collapse text-left type-sm">
        <thead
          className={cn(
            "bg-[var(--surface-muted)]",
            stickyHeader && "sticky top-0 z-10 backdrop-blur",
          )}
        >
          <tr className="border-b border-[var(--border)]">
            {onToggleRow ? (
              <th scope="col" className={cn(pad, "w-10")}>
                <span className="sr-only">Sélectionner</span>
              </th>
            ) : null}
            {columns.map((col) => (
              <th
                key={col.id}
                scope="col"
                className={cn(
                  pad,
                  "type-label uppercase tracking-wide text-[var(--text-secondary)]",
                  col.align === "right" && "text-right",
                  col.align === "center" && "text-center",
                  col.numeric && "tabular-nums",
                  col.className,
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const key = rowKey(row);
            const selected = selectedKeys?.has(key);
            return (
              <tr
                key={key}
                className={cn(
                  "border-b border-[var(--border-subtle)] last:border-b-0 transition-colors",
                  "hover:bg-[var(--primary-soft)]",
                  selected && "bg-[var(--primary-soft)]",
                )}
                data-selected={selected || undefined}
              >
                {onToggleRow ? (
                  <td className={pad}>
                    <input
                      type="checkbox"
                      className="atlas-checkbox"
                      checked={!!selected}
                      onChange={() => onToggleRow(key)}
                      aria-label={`Sélectionner la ligne ${key}`}
                    />
                  </td>
                ) : null}
                {columns.map((col) => (
                  <td
                    key={col.id}
                    className={cn(
                      pad,
                      "text-[var(--text-primary)]",
                      col.align === "right" && "text-right",
                      col.align === "center" && "text-center",
                      col.numeric && "tabular-nums",
                      col.className,
                    )}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
