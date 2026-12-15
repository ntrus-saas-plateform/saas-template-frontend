/**
 * Commercial Ecosystem supervision helpers.
 * Aggregate authoritative domain payloads; never invent KPIs.
 */

export type MetricAvailability =
  | "available"
  | "unavailable"
  | "forbidden"
  | "loading";

export type CommercialMetric = {
  key: string;
  label: string;
  value: string | number | null;
  href?: string;
  hint?: string;
  availability: MetricAvailability;
};

export function metricDisplay(m: CommercialMetric): string {
  if (m.availability === "loading") return "…";
  if (m.availability === "forbidden") return "—";
  if (m.availability === "unavailable") return "Indisponible";
  if (m.value == null) return "—";
  return String(m.value);
}

export function unwrapData<T>(raw: unknown): T | null {
  if (raw == null || typeof raw !== "object") return null;
  const r = raw as { data?: T } & T;
  if ("data" in r && r.data != null && typeof r.data === "object") {
    return r.data as T;
  }
  return r as T;
}

export function countByStatus(
  rows: Array<{ status?: string | null }>,
  status: string,
): number {
  const target = status.toUpperCase();
  return rows.filter((r) => String(r.status ?? "").toUpperCase() === target)
    .length;
}

export type CommercialCatalogProjection = {
  view: string;
  plans: Array<{ status?: string; productId?: string; verticalId?: string }>;
  packages: Array<{ status?: string; productId?: string; verticalId?: string }>;
  addons: Array<{ status?: string }>;
  priceBooks: Array<{ status?: string }>;
  enterpriseTemplates: Array<{ status?: string }>;
  note?: string;
};

export function parseCommercialCatalog(
  raw: unknown,
): CommercialCatalogProjection | null {
  const data = unwrapData<CommercialCatalogProjection>(raw);
  if (!data || !Array.isArray(data.plans)) return null;
  return {
    view: String(data.view ?? "GLOBAL"),
    plans: data.plans ?? [],
    packages: data.packages ?? [],
    addons: data.addons ?? [],
    priceBooks: data.priceBooks ?? [],
    enterpriseTemplates: data.enterpriseTemplates ?? [],
    note: data.note,
  };
}

export type SalesOverviewShape = {
  accountsTotal?: number;
  leadsTotal?: number;
  openTasks?: number;
  opportunitiesOpen?: number;
  pipelineValue?: number | null;
  currency?: string | null;
  note?: string;
  [key: string]: unknown;
};

export function parseSalesOverview(raw: unknown): SalesOverviewShape | null {
  const data = unwrapData<Record<string, unknown>>(raw);
  if (!data) return null;
  return data as SalesOverviewShape;
}

/** Distinguish pipeline money from revenue — never label pipeline as revenue. */
export function pipelineLabel(currency?: string | null): string {
  return currency
    ? `Pipeline ouvert (${currency}) — pas du revenu reconnu`
    : "Pipeline ouvert — pas du revenu reconnu";
}
