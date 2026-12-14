/** P7 — Provisioning Overview (console dashboard). Mirrors backend `provisioning-overview.ts`. */
export type OverviewIndicatorStatus = "OK" | "UNAVAILABLE" | "NOT_TRACKED";
export type OverviewTone = "neutral" | "positive" | "warning" | "critical";

export type OverviewIndicator = {
  key: string;
  value: number | null;
  status: OverviewIndicatorStatus;
  tone: OverviewTone;
  source: string;
  states: string[];
  href?: string;
};

export type OverviewActivityItem = {
  kind:
    | "request"
    | "workflow_failed"
    | "workflow_intervention"
    | "human_task"
    | "activation"
    | "lifecycle"
    | "divergence"
    | "backend";
  id: string;
  status: string;
  productId: string | null;
  tenantId: string | null;
  label: string;
  at: string;
  href: string;
};

export type ProvisioningOverview = {
  generatedAt: string;
  filters: {
    productId: string | null;
    environmentSlot: string | null;
    from: string | null;
    to: string | null;
  };
  indicators: OverviewIndicator[];
  divergencesBySeverity: Record<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL", number> | null;
  sources: Record<string, "OK" | "UNAVAILABLE">;
  queues: {
    recentRequests: OverviewActivityItem[];
    interventions: OverviewActivityItem[];
    failures: OverviewActivityItem[];
    recentActivations: OverviewActivityItem[];
    recentLifecycle: OverviewActivityItem[];
    divergences: OverviewActivityItem[];
    backendAlerts: OverviewActivityItem[];
  };
};
