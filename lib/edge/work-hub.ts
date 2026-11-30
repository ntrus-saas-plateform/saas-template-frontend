/**
 * UX-05 — Cross-workspace work hub helpers.
 * Pure presentation / unwrap utilities — no fabricated domain state.
 */

export type WorkHubSection =
  | "overview"
  | "journeys"
  | "workflows"
  | "actions"
  | "approvals"
  | "exceptions"
  | "activity"
  | "notifications";

export const WORK_HUB_SECTION_IDS: WorkHubSection[] = [
  "overview",
  "journeys",
  "workflows",
  "actions",
  "approvals",
  "exceptions",
  "activity",
  "notifications",
];

/** Cross-domain journey templates — navigation + monitoring only (no invented orchestration). */
export type WorkJourneyTemplate = {
  id: string;
  title: string;
  description: string;
  domains: string[];
  monitorHref: string;
  startHref?: string;
};

export const WORK_JOURNEY_TEMPLATES: WorkJourneyTemplate[] = [
  {
    id: "customer-to-activation",
    title: "Customer → Activation",
    description:
      "Acquisition → offer → subscription → billing → tenant → provisioning → readiness → activation.",
    domains: ["P10", "P5", "P6", "P8", "P7"],
    monitorHref: "/edge/work?section=workflows",
    startHref: "/edge/acquisition",
  },
  {
    id: "subscription-change",
    title: "Subscription change",
    description:
      "Requested change → approvals → entitlements → billing → provisioning/config sync.",
    domains: ["P5", "P6", "P7"],
    monitorHref: "/edge/work?section=approvals",
    startHref: "/edge/subscriptions",
  },
  {
    id: "renewal",
    title: "Renewal",
    description:
      "Renewal detection → commercial conditions → billing → subscription renew → entitlements.",
    domains: ["P11", "P5", "P6"],
    monitorHref: "/edge/revenue?section=renewals",
    startHref: "/edge/revenue",
  },
  {
    id: "provisioning-recovery",
    title: "Provisioning recovery",
    description:
      "Failed job → inspect → retry eligibility → authorized recovery → reconcile.",
    domains: ["P7", "P9"],
    monitorHref: "/edge/work?section=exceptions",
    startHref: "/edge/provisioning-requests",
  },
  {
    id: "suspend-reactivate",
    title: "Suspension / reactivation",
    description:
      "Customer/tenant context → subscription + financial/security gates → domain operations.",
    domains: ["P5", "P6", "P8"],
    monitorHref: "/edge/tenants",
    startHref: "/edge/subscriptions",
  },
];

export type JourneyTimelineEvent = {
  id: string;
  at: string;
  label: string;
  source: string;
  href?: string;
  status?: string;
};

/** Compose a chronological timeline from authoritative workflow history + steps. */
export function buildWorkflowJourneyTimeline(input: {
  instance?: {
    id: string;
    correlationId?: string | null;
    subscriptionId?: string | null;
    productId?: string | null;
    provisioningRequestId?: string | null;
    state?: string;
    createdAt?: string;
    updatedAt?: string;
    startedAt?: string | null;
    completedAt?: string | null;
  } | null;
  steps?: Array<{
    id: string;
    stepKey: string;
    status: string;
    startedAt?: string | null;
    finishedAt?: string | null;
    createdAt?: string;
    errorClass?: string | null;
  }>;
  history?: Array<{
    id: string;
    action: string;
    fromStatus?: string | null;
    toStatus?: string | null;
    actorId?: string;
    createdAt: string;
    reason?: string | null;
  }>;
}): JourneyTimelineEvent[] {
  const events: JourneyTimelineEvent[] = [];
  const inst = input.instance;
  if (inst?.createdAt) {
    events.push({
      id: `inst-created-${inst.id}`,
      at: inst.createdAt,
      label: "Workflow instance created",
      source: "P7 Workflow",
      status: inst.state,
      href: `/edge/provisioning/workflows/${inst.id}`,
    });
  }
  if (inst?.startedAt) {
    events.push({
      id: `inst-started-${inst.id}`,
      at: inst.startedAt,
      label: "Execution started",
      source: "P7 Workflow",
      status: inst.state,
    });
  }
  for (const s of input.steps ?? []) {
    const at = s.finishedAt || s.startedAt || s.createdAt;
    if (!at) continue;
    events.push({
      id: `step-${s.id}`,
      at,
      label: `Step ${s.stepKey}${s.errorClass ? ` · ${s.errorClass}` : ""}`,
      source: "P7 Step",
      status: s.status,
    });
  }
  for (const h of input.history ?? []) {
    events.push({
      id: `hist-${h.id}`,
      at: h.createdAt,
      label: `${h.action}${h.fromStatus || h.toStatus ? ` (${h.fromStatus ?? "?"}→${h.toStatus ?? "?"})` : ""}`,
      source: "P7 History",
      status: h.toStatus ?? undefined,
    });
  }
  if (inst?.completedAt) {
    events.push({
      id: `inst-completed-${inst.id}`,
      at: inst.completedAt,
      label: "Workflow completed",
      source: "P7 Workflow",
      status: inst.state,
    });
  }
  if (inst?.subscriptionId) {
    events.push({
      id: `link-sub-${inst.subscriptionId}`,
      at: inst.updatedAt || inst.createdAt || new Date(0).toISOString(),
      label: "Related subscription",
      source: "P5",
      href: `/edge/subscriptions/${inst.subscriptionId}`,
    });
  }
  if (inst?.provisioningRequestId) {
    events.push({
      id: `link-prov-${inst.provisioningRequestId}`,
      at: inst.updatedAt || inst.createdAt || new Date(0).toISOString(),
      label: "Related provisioning request",
      source: "P7 Prov",
      href: `/edge/provisioning-requests/${inst.provisioningRequestId}`,
    });
  }
  return events.sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );
}

export const WORK_HUB_COMMAND_SHORTCUTS: Array<{
  id: string;
  label: string;
  href: string;
  keywords: string;
}> = [
  {
    id: "cmd-work-overview",
    label: "Open Work Hub",
    href: "/edge/work",
    keywords: "work hub overview coordination",
  },
  {
    id: "cmd-work-journeys",
    label: "Open Journeys",
    href: "/edge/work?section=journeys",
    keywords: "journey activation renewal recovery",
  },
  {
    id: "cmd-work-workflows",
    label: "Open Workflow Center",
    href: "/edge/work?section=workflows",
    keywords: "workflow instances stages dlq",
  },
  {
    id: "cmd-work-actions",
    label: "Open Action Center",
    href: "/edge/work?section=actions",
    keywords: "tasks actions assign",
  },
  {
    id: "cmd-work-approvals",
    label: "Open Approval Center",
    href: "/edge/work?section=approvals",
    keywords: "approvals decide governance",
  },
  {
    id: "cmd-work-exceptions",
    label: "Open Exception Center",
    href: "/edge/work?section=exceptions",
    keywords: "exceptions recovery incidents",
  },
  {
    id: "cmd-work-notifications",
    label: "Open Notifications",
    href: "/edge/work?section=notifications",
    keywords: "alerts notifications inbox",
  },
  {
    id: "cmd-work-activity",
    label: "Open Activity",
    href: "/edge/work?section=activity",
    keywords: "audit activity events",
  },
];

export function unwrapListItems<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const root = data as Record<string, unknown>;
    const nested =
      root.data && typeof root.data === "object"
        ? (root.data as Record<string, unknown>)
        : root;
    if (Array.isArray(nested.items)) return nested.items as T[];
    if (Array.isArray(nested.data)) return nested.data as T[];
  }
  return [];
}

export function unwrapListTotal(data: unknown): number | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const nested =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;
  const total = nested.total;
  return typeof total === "number" && Number.isFinite(total) ? total : null;
}

export function shortId(id: string | null | undefined, n = 8): string {
  if (!id) return "—";
  return id.length <= n ? id : `${id.slice(0, n)}…`;
}

export function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

/** Overdue when dueAt is a valid past timestamp (open items only — caller filters status). */
export function isOverdueDueAt(
  dueAt: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!dueAt) return false;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() < now.getTime();
}

/**
 * Surface readable keys from P7 executionContext — not a saga SoT;
 * use for inspector correlation only.
 */
export function summarizeExecutionContext(
  ctx: Record<string, unknown> | null | undefined,
  maxKeys = 8,
): string[] {
  if (!ctx || typeof ctx !== "object") return [];
  return Object.keys(ctx).slice(0, maxKeys);
}

/** True when a human workflow task looks approval-eligible (server still authoritative). */
export function isPendingApprovalTask(status: string | null | undefined): boolean {
  const s = String(status ?? "").toUpperCase();
  return ["PENDING", "OPEN", "ASSIGNED", "AWAITING_APPROVAL", "IN_REVIEW"].includes(
    s,
  );
}

export function isOpenWorkStatus(status: string | null | undefined): boolean {
  const s = String(status ?? "").toUpperCase();
  return ![
    "COMPLETED",
    "CLOSED",
    "RESOLVED",
    "CANCELLED",
    "CANCELED",
    "REJECTED",
    "EXPIRED",
    "DONE",
  ].includes(s);
}

export function workHubHref(section?: WorkHubSection): string {
  if (!section || section === "overview") return "/edge/work";
  return `/edge/work?section=${section}`;
}

/** Case-insensitive substring match across selected fields. */
export function matchesWorkQuery(
  q: string,
  fields: Array<string | null | undefined>,
): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((f) => String(f ?? "").toLowerCase().includes(needle));
}

export function matchesStatusFilter(
  status: string | null | undefined,
  filter: string,
): boolean {
  const f = filter.trim();
  if (!f || f === "ALL") return true;
  return String(status ?? "").toUpperCase() === f.toUpperCase();
}

export type SubscriptionApprovalDecisionTarget =
  | { kind: "change"; subscriptionId: string; changeId: string }
  | { kind: "subscription"; subscriptionId: string }
  | { kind: "unsupported" };

/** Map pending approval row to the authoritative mutation target. */
export function resolveSubscriptionApprovalTarget(row: {
  subscriptionId?: string | null;
  changeRequestId?: string | null;
}): SubscriptionApprovalDecisionTarget {
  const sub = row.subscriptionId?.trim();
  const change = row.changeRequestId?.trim();
  if (sub && change) return { kind: "change", subscriptionId: sub, changeId: change };
  if (sub) return { kind: "subscription", subscriptionId: sub };
  return { kind: "unsupported" };
}

/** Stage presentation from authoritative step status — no invented %. */
export function workflowStageTone(
  status: string | null | undefined,
): "completed" | "current" | "pending" | "failed" | "skipped" | "blocked" {
  const s = String(status ?? "").toUpperCase();
  if (["SUCCEEDED", "COMPLETED", "DONE"].includes(s)) return "completed";
  if (["FAILED", "TIMED_OUT", "ERROR"].includes(s)) return "failed";
  if (["SKIPPED", "CANCELLED", "CANCELED"].includes(s)) return "skipped";
  if (["BLOCKED", "WAITING", "AWAITING_APPROVAL", "PAUSED"].includes(s))
    return "blocked";
  if (["RUNNING", "IN_PROGRESS", "ACTIVE", "CLAIMED"].includes(s)) return "current";
  return "pending";
}
