/**
 * Global Console dashboard helpers — unwrap authoritative API payloads.
 * Never invent metrics; missing/error → explicit unavailable.
 */

export type MetricAvailability = "available" | "unavailable" | "forbidden" | "loading";

export type DashboardMetric = {
  key: string;
  label: string;
  value: string | number | null;
  href?: string;
  hint?: string;
  availability: MetricAvailability;
  numeric?: boolean;
};

export function unwrapData<T>(raw: unknown): T | null {
  if (raw == null) return null;
  if (typeof raw !== "object") return null;
  const r = raw as { data?: T } & T;
  if ("data" in r) {
    if (r.data != null && typeof r.data === "object") {
      return r.data as T;
    }
    // Envelope present but empty — do not treat `{ data: undefined }` as T.
    const extras = Object.keys(r).filter(
      (k) => k !== "data" && k !== "pagination" && k !== "error",
    );
    if (extras.length === 0) return null;
  }
  return r as T;
}

export function pickNumber(
  source: Record<string, unknown> | null | undefined,
  keys: string[],
): number | null {
  if (!source) return null;
  for (const key of keys) {
    const v = source[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) {
      return Number(v);
    }
  }
  return null;
}

export function metricDisplay(m: DashboardMetric): string {
  if (m.availability === "loading") return "…";
  if (m.availability === "forbidden") return "—";
  if (m.availability === "unavailable") return "Indisponible";
  if (m.value == null) return "—";
  return String(m.value);
}

export type SubscriptionOverviewShape = {
  total?: number;
  active?: number;
  suspended?: number;
  cancelled?: number;
  pastDue?: number;
  renewingSoon?: number;
  [key: string]: unknown;
};

export function parseSubscriptionOverview(
  raw: unknown,
): SubscriptionOverviewShape | null {
  const data = unwrapData<Record<string, unknown>>(raw);
  if (!data) return null;
  return data as SubscriptionOverviewShape;
}

export type BillingOverviewShape = {
  invoiceCount?: number;
  openInvoices?: number;
  failedPayments?: number;
  outstandingAmount?: number;
  currency?: string;
  [key: string]: unknown;
};

export function parseBillingOverview(raw: unknown): BillingOverviewShape | null {
  const data = unwrapData<Record<string, unknown>>(raw);
  if (!data) return null;
  return data as BillingOverviewShape;
}

export function parseProvisioningStats(raw: unknown): {
  total: number;
  requested: number;
  accepted: number;
  rejected: number;
  cancelled: number;
  failed: number;
} | null {
  const data = unwrapData<Record<string, unknown>>(raw);
  if (!data) return null;
  const total = pickNumber(data, ["total"]);
  if (total == null) return null;
  return {
    total,
    requested: pickNumber(data, ["requested"]) ?? 0,
    accepted: pickNumber(data, ["accepted"]) ?? 0,
    rejected: pickNumber(data, ["rejected"]) ?? 0,
    cancelled: pickNumber(data, ["cancelled"]) ?? 0,
    failed: pickNumber(data, ["failed"]) ?? 0,
  };
}

export type SalesOverviewShape = {
  accountsTotal?: number;
  leadsTotal?: number;
  openTasks?: number;
  inboxPending?: number;
  note?: string;
  [key: string]: unknown;
};

export function parseSalesOverview(raw: unknown): SalesOverviewShape | null {
  const data = unwrapData<Record<string, unknown>>(raw);
  if (!data) return null;
  return data as SalesOverviewShape;
}

/** Aggregate status counts from vertical list pages (client-side pagination). */
export function aggregateVerticalStatusCounts(
  items: Array<{ status?: string | null }>,
): Record<string, number> {
  const byStatus = new Map<string, number>();
  for (const v of items) {
    const st = String(v.status ?? "UNKNOWN").toUpperCase();
    byStatus.set(st, (byStatus.get(st) ?? 0) + 1);
  }
  return Object.fromEntries(byStatus);
}

export type NormalizedOperationalAlert = {
  id: string;
  title: string;
  severity: string;
  status: string;
  incidentId: string | null;
  serviceId: string | null;
};

/** Normalize listOperationalAlerts envelopes into alert rows. */
/** Backend registry lifecycle distribution — registration ≠ connectivity. */
export function aggregateBackendLifecycleCounts(
  items: Array<{ lifecycleStatus?: string | null; status?: string | null }>,
): Record<string, number> {
  const by = new Map<string, number>();
  for (const b of items) {
    const st = String(b.lifecycleStatus ?? b.status ?? "UNKNOWN").toUpperCase();
    by.set(st, (by.get(st) ?? 0) + 1);
  }
  return Object.fromEntries(by);
}

/** Extract paginated total without treating missing as 0. */
export function unwrapListTotal(raw: unknown): number | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as {
    total?: number;
    data?: { total?: number; items?: unknown[] } | unknown[];
    items?: unknown[];
  };
  if (typeof r.total === "number" && Number.isFinite(r.total)) return r.total;
  if (r.data && typeof r.data === "object" && !Array.isArray(r.data)) {
    const d = r.data as { total?: number };
    if (typeof d.total === "number" && Number.isFinite(d.total)) return d.total;
  }
  return null;
}

export type EcosystemHealthTone = "success" | "warning" | "danger" | "neutral" | "info";

export function ecosystemHealthFromOps(input: {
  availability?: string | null;
  activeAlerts?: number | null;
  openIncidents?: number | null;
  majorIncidents?: number | null;
}): { tone: EcosystemHealthTone; label: string } {
  const avail = String(input.availability ?? "UNKNOWN").toUpperCase();
  const major = input.majorIncidents ?? 0;
  const open = input.openIncidents ?? 0;
  const alerts = input.activeAlerts ?? 0;
  if (avail === "UNAVAILABLE" || major > 0) {
    return { tone: "danger", label: "Dégradation majeure" };
  }
  if (avail === "PARTIAL" || open > 0 || alerts > 0) {
    return {
      tone: "warning",
      label:
        alerts > 0
          ? `${alerts} alerte active${alerts > 1 ? "s" : ""}`
          : open > 0
            ? `${open} incident ouvert${open > 1 ? "s" : ""}`
            : "Disponibilité partielle",
    };
  }
  if (avail === "HEALTHY" || avail === "OK") {
    return { tone: "success", label: "Tous les systèmes sont opérationnels" };
  }
  return { tone: "neutral", label: "Statut inconnu" };
}

export type QuickNavItem = {
  href: string;
  label: string;
  description?: string;
};

export function filterQuickNav(
  items: Array<{
    href: string;
    label: string;
    description?: string;
    requiredAnyPermissions?: string[];
    scope?: string;
  }>,
  permissions: string[],
  hasAny: (perms: string[], required: string[]) => boolean,
): QuickNavItem[] {
  return items
    .filter((i) => i.scope !== "workspace")
    .filter(
      (i) =>
        !i.requiredAnyPermissions?.length ||
        hasAny(permissions, i.requiredAnyPermissions),
    )
    .map((i) => ({
      href: i.href,
      label: i.label,
      description: i.description,
    }));
}

export function normalizeOperationalAlerts(
  raw: unknown,
  limit = 6,
): NormalizedOperationalAlert[] {
  if (!raw || typeof raw !== "object") return [];
  const r = raw as {
    data?: { items?: unknown[] } | unknown[];
    items?: unknown[];
  };
  const page = Array.isArray(r.data)
    ? r.data
    : Array.isArray(r.data?.items)
      ? r.data.items
      : Array.isArray(r.items)
        ? r.items
        : [];
  return page
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) => ({
      id: String(x.id ?? ""),
      title: String(x.title ?? "Alerte"),
      severity: String(x.severity ?? "INFO"),
      status: String(x.status ?? ""),
      incidentId:
        typeof x.incidentId === "string" && x.incidentId
          ? x.incidentId
          : null,
      serviceId:
        typeof x.serviceId === "string" && x.serviceId ? x.serviceId : null,
    }))
    .filter((x) => x.id)
    .slice(0, limit);
}
