import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

type PaginationProps = {
  page: number;
  pageSize: number;
  total?: number;
  hasMore?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  className?: string;
  /** Visible words; French by default (ERP shell), the Edge console passes its own. */
  labels?: Partial<PaginationLabels>;
};

export type PaginationLabels = {
  rowsPerPage: string;
  of: string;
  first: string;
  previous: string;
  next: string;
  last: string;
};

const FRENCH_LABELS: PaginationLabels = {
  rowsPerPage: "Lignes par page",
  of: "sur",
  first: "Première page",
  previous: "Page précédente",
  next: "Page suivante",
  last: "Dernière page",
};

export const ENGLISH_PAGINATION_LABELS: PaginationLabels = {
  rowsPerPage: "Lignes par page",
  of: "of",
  first: "Première page",
  previous: "Page précédente",
  next: "Page suivante",
  last: "Dernière page",
};

export function Pagination({
  page,
  pageSize,
  total,
  hasMore,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 25, 50],
  className,
  labels,
}: PaginationProps) {
  const t = { ...FRENCH_LABELS, ...labels };
  const totalPages =
    total != null ? Math.max(1, Math.ceil(total / pageSize)) : undefined;
  const canPrev = page > 1;
  const canNext =
    totalPages != null ? page < totalPages : Boolean(hasMore);

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to =
    total != null ? Math.min(page * pageSize, total) : page * pageSize;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-[var(--space-3)] type-sm text-[var(--text-secondary)]",
        className,
      )}
    >
      <div className="flex items-center gap-[var(--space-2)]">
        <span>{t.rowsPerPage}</span>
        {onPageSizeChange ? (
          <Select
            aria-label={t.rowsPerPage}
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 w-auto min-w-16"
          >
            {pageSizeOptions.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        ) : (
          <span className="font-semibold text-[var(--text-primary)]">{pageSize}</span>
        )}
      </div>
      <div className="flex items-center gap-[var(--space-3)]">
        <span>
          {total != null ? `${from}–${to} ${t.of} ${total}` : `Page ${page}`}
        </span>
        <div className="flex items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canPrev}
            aria-label={t.first}
            onClick={() => onPageChange(1)}
          >
            <ChevronsLeft aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canPrev}
            aria-label={t.previous}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span className="min-w-8 px-[var(--space-2)] text-center font-semibold text-[var(--primary)]">
            {page}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canNext}
            aria-label={t.next}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canNext || totalPages == null}
            aria-label={t.last}
            onClick={() => totalPages != null && onPageChange(totalPages)}
          >
            <ChevronsRight aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}
