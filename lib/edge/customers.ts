import type { CommercialAccount } from "@/types/edge-customers";

export const ACCOUNT_STATUS_LABELS: Record<string, string> = {
  PROSPECT: "Prospect",
  QUALIFIED: "Qualifié",
  ACTIVE_CUSTOMER: "Client actif",
  INACTIVE: "Inactif",
  ARCHIVED: "Archivé",
  MERGED: "Fusionné",
};

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  PROSPECT_ORGANIZATION: "Organisation prospect",
  BUSINESS_ORGANIZATION: "Organisation professionnelle",
  CORPORATE_GROUP: "Groupe d’entreprises",
  HOLDING: "Holding",
  SUBSIDIARY: "Filiale",
  FRANCHISE_GROUP: "Groupe de franchise",
  DISTRIBUTION_PARTNER: "Partenaire de distribution",
  RESELLER: "Revendeur",
  STRATEGIC_ACCOUNT: "Compte stratégique",
  EXISTING_COMMERCIAL_ACCOUNT: "Compte commercial existant",
};

export const ACCOUNT_STATUS_OPTIONS = Object.keys(ACCOUNT_STATUS_LABELS);
export const ACCOUNT_TYPE_OPTIONS = Object.keys(ACCOUNT_TYPE_LABELS);

export const COMPANY_SIZE_OPTIONS = [
  "SOLO",
  "MICRO",
  "SMALL",
  "MEDIUM",
  "LARGE",
  "ENTERPRISE",
] as const;

export function accountDisplayName(account: Pick<CommercialAccount, "legalName" | "tradeName">): string {
  return account.tradeName?.trim() || account.legalName;
}

export function accountStatusLabel(status: string): string {
  return ACCOUNT_STATUS_LABELS[status] ?? status;
}

export function accountTypeLabel(type: string): string {
  return ACCOUNT_TYPE_LABELS[type] ?? type;
}

/** Status badge tone for UX-02 StatusBadge / Badge. */
export function accountStatusTone(
  status: string,
): "success" | "warning" | "danger" | "neutral" | "info" {
  switch (status) {
    case "ACTIVE_CUSTOMER":
      return "success";
    case "QUALIFIED":
    case "PROSPECT":
      return "info";
    case "INACTIVE":
      return "warning";
    case "ARCHIVED":
    case "MERGED":
      return "neutral";
    default:
      return "neutral";
  }
}

export function unwrapAccountList(raw: unknown): {
  items: CommercialAccount[];
  total: number;
} {
  if (!raw || typeof raw !== "object") return { items: [], total: 0 };
  const r = raw as {
    data?: { items?: unknown[]; total?: number } | unknown[];
    items?: unknown[];
    total?: number;
  };
  const page =
    r.data && typeof r.data === "object" && !Array.isArray(r.data)
      ? r.data
      : r;
  const itemsRaw = Array.isArray(page)
    ? page
    : Array.isArray((page as { items?: unknown[] }).items)
      ? (page as { items: unknown[] }).items
      : Array.isArray(r.items)
        ? r.items
        : [];
  const items = itemsRaw.filter(
    (x): x is CommercialAccount =>
      !!x && typeof x === "object" && typeof (x as CommercialAccount).id === "string",
  );
  const total =
    typeof (page as { total?: number }).total === "number"
      ? (page as { total: number }).total
      : typeof r.total === "number"
        ? r.total
        : items.length;
  return { items, total };
}

export function unwrapAccount(raw: unknown): CommercialAccount | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as { data?: CommercialAccount } & Partial<CommercialAccount>;
  if (r.data && typeof r.data === "object" && typeof r.data.id === "string") {
    return r.data;
  }
  if (typeof r.id === "string") return r as CommercialAccount;
  return null;
}

export function unwrapList<T extends { id: string }>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (!raw || typeof raw !== "object") return [];
  const r = raw as { data?: unknown; items?: unknown[] };
  if (Array.isArray(r.data)) return r.data as T[];
  if (r.data && typeof r.data === "object" && Array.isArray((r.data as { items?: unknown[] }).items)) {
    return (r.data as { items: T[] }).items;
  }
  if (Array.isArray(r.items)) return r.items as T[];
  return [];
}

export function formatAccountCreatedResult(raw: unknown): {
  account: CommercialAccount | null;
  duplicateWarnings: unknown[];
} {
  if (!raw || typeof raw !== "object") {
    return { account: null, duplicateWarnings: [] };
  }
  const r = raw as {
    data?: { account?: CommercialAccount; duplicateWarnings?: unknown[] };
    account?: CommercialAccount;
    duplicateWarnings?: unknown[];
  };
  const payload = r.data ?? r;
  return {
    account: payload.account ?? unwrapAccount(payload) ?? null,
    duplicateWarnings: Array.isArray(payload.duplicateWarnings)
      ? payload.duplicateWarnings
      : [],
  };
}

/** Lifecycle transitions allowed by P4 domain (mirror BE). */
export const ACCOUNT_STATUS_TRANSITIONS: Record<string, readonly string[]> = {
  PROSPECT: ["QUALIFIED", "INACTIVE", "ARCHIVED"],
  QUALIFIED: ["ACTIVE_CUSTOMER", "INACTIVE", "ARCHIVED"],
  ACTIVE_CUSTOMER: ["INACTIVE", "ARCHIVED"],
  INACTIVE: ["PROSPECT", "QUALIFIED", "ACTIVE_CUSTOMER", "ARCHIVED"],
  ARCHIVED: [],
  MERGED: [],
};

export function nextAccountStatuses(current: string): string[] {
  return [...(ACCOUNT_STATUS_TRANSITIONS[current] ?? [])];
}

export type SalesSavedView = {
  id: string;
  name: string;
  scope: string;
  entityType: string;
  filters?: Record<string, unknown> | null;
  columns?: unknown[] | null;
  isDefault?: boolean;
};

export type BulkAssignResult = {
  accountId: string;
  ok: boolean;
  error?: string;
};

export function unwrapSavedViews(raw: unknown): SalesSavedView[] {
  return unwrapList<SalesSavedView>(raw).filter((v) => Boolean(v.id && v.name));
}

export function unwrapAdministrators(raw: unknown): Array<{
  id: string;
  label: string;
}> {
  const list = (() => {
    if (Array.isArray(raw)) return raw;
    if (!raw || typeof raw !== "object") return [];
    const r = raw as { data?: unknown; items?: unknown[] };
    if (Array.isArray(r.data)) return r.data;
    if (
      r.data &&
      typeof r.data === "object" &&
      Array.isArray((r.data as { items?: unknown[] }).items)
    ) {
      return (r.data as { items: unknown[] }).items;
    }
    if (Array.isArray(r.items)) return r.items;
    return [];
  })();
  return list
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) => {
      const id = String(x.id ?? "");
      const label = String(
        x.displayName ?? x.name ?? x.email ?? id.slice(0, 8),
      );
      return { id, label };
    })
    .filter((x) => x.id);
}

export function accountsFiltersFromSavedView(
  view: SalesSavedView | null | undefined,
): { q: string; status: string; unassignedOnly: boolean; ownerAdministratorId: string } {
  const f = (view?.filters ?? {}) as Record<string, unknown>;
  return {
    q: typeof f.q === "string" ? f.q : "",
    status: typeof f.status === "string" ? f.status : "",
    unassignedOnly: f.unassignedOnly === true || f.unassignedOnly === "true",
    ownerAdministratorId:
      typeof f.ownerAdministratorId === "string" ? f.ownerAdministratorId : "",
  };
}

export function summarizeBulkAssign(results: BulkAssignResult[]): {
  ok: number;
  failed: number;
} {
  return {
    ok: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
  };
}

export function unwrapExportJob(raw: unknown): {
  id?: string;
  status: string;
  rowCount: number;
  format: string;
  denialReason?: string | null;
  payload: CommercialAccount[];
} {
  if (!raw || typeof raw !== "object") {
    return { status: "UNKNOWN", rowCount: 0, format: "JSON", payload: [] };
  }
  const r = raw as {
    data?: Record<string, unknown>;
  } & Record<string, unknown>;
  const job = (r.data && typeof r.data === "object" ? r.data : r) as Record<
    string,
    unknown
  >;
  const payloadRaw = Array.isArray(job.payload) ? job.payload : [];
  const payload = payloadRaw.filter(
    (x): x is CommercialAccount =>
      !!x && typeof x === "object" && typeof (x as CommercialAccount).id === "string",
  );
  return {
    id: typeof job.id === "string" ? job.id : undefined,
    status: String(job.status ?? "UNKNOWN"),
    rowCount:
      typeof job.rowCount === "number" ? job.rowCount : payload.length,
    format: String(job.format ?? "JSON"),
    denialReason:
      typeof job.denialReason === "string" ? job.denialReason : null,
    payload,
  };
}

export function accountsToCsv(accounts: CommercialAccount[]): string {
  const headers = [
    "id",
    "accountNumber",
    "legalName",
    "tradeName",
    "accountType",
    "status",
    "country",
    "industry",
    "legalIdentifier",
    "emailDomain",
    "ownerAdministratorId",
    "verticalId",
    "updatedAt",
  ];
  const escape = (v: unknown) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [headers.join(",")];
  for (const a of accounts) {
    lines.push(
      [
        a.id,
        a.accountNumber,
        a.legalName,
        a.tradeName,
        a.accountType,
        a.status,
        a.country,
        a.industry,
        a.legalIdentifier,
        a.emailDomainNormalized,
        a.ownerAdministratorId,
        a.verticalId,
        a.updatedAt,
      ]
        .map(escape)
        .join(","),
    );
  }
  return lines.join("\n");
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = "text/csv;charset=utf-8",
) {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Stakeholder types allowed by P4 contact CHECK constraint. */
export const CONTACT_STAKEHOLDER_TYPES = [
  "PRIMARY_CONTACT",
  "DECISION_MAKER",
  "ECONOMIC_BUYER",
  "TECHNICAL_BUYER",
  "IT_MANAGER",
  "BUSINESS_OWNER",
  "PROCUREMENT_MANAGER",
  "FINANCE_CONTACT",
  "LEGAL_CONTACT",
  "END_USER_REPRESENTATIVE",
  "EXECUTIVE_SPONSOR",
  "INFLUENCER",
  "PARTNER_REPRESENTATIVE",
] as const;

