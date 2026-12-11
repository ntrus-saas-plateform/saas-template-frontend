"use client";

/**
 * UX-03 — Global Console ecosystem dashboard.
 * Permission-aware widgets; authoritative API data only; no fabricated metrics.
 */
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Building2,
  Cable,
  CreditCard,
  Inbox,
  Package,
  RefreshCw,
  ServerCog,
  ShoppingBag,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi-card";
import { NumberValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageHeader } from "@/components/shell/page-header";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import {
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { unwrapRuntimeStatus } from "@/components/edge/status/runtime-status";
import { edgeApi } from "@/lib/api/edge";
import { resolveOperationalAlertHref } from "@/lib/edge/alert-deep-link";
import {
  aggregateBackendLifecycleCounts,
  aggregateVerticalStatusCounts,
  ecosystemHealthFromOps,
  filterQuickNav,
  metricDisplay,
  normalizeOperationalAlerts,
  parseBillingOverview,
  parseProvisioningStats,
  parseSalesOverview,
  parseSubscriptionOverview,
  unwrapData,
  unwrapListTotal,
  type DashboardMetric,
} from "@/lib/edge/global-dashboard";
import { EDGE_NAV_GROUPS } from "@/lib/edge/nav-registry";
import { findWorkspaceOption } from "@/lib/edge/resolve-active-vertical";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { useEdgeSession } from "@/providers/edge-session-provider";
import { cn } from "@/lib/utils";
import type { OperationsOverview } from "@/types/edge-platform-operations";
import type { TenantPortfolioMetrics } from "@/types/edge-tenant-management";
import type { AcquisitionOverview } from "@/types/edge-acquisition";
import type { RevenueOverview } from "@/types/edge-revenue-operations";

function MetricLink({ metric }: { metric: DashboardMetric }) {
  const body = (
    <div
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-[var(--space-4)] py-[var(--space-4)] shadow-[var(--elevation-1-shadow)] transition-[border-color,box-shadow,transform] duration-[var(--transition-fast)]",
        metric.href &&
          "hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--elevation-2-shadow)]",
      )}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,var(--primary),var(--accent))]"
      />
      <p className="pt-1 type-overline">{metric.label}</p>
      <p
        className={cn(
          "mt-1 type-lg font-semibold text-[var(--text-primary)]",
          metric.numeric && "tabular-nums",
          metric.availability === "unavailable" && "text-[var(--text-muted)]",
        )}
      >
        {metricDisplay(metric)}
      </p>
      {metric.hint ? (
        <p className="mt-1 type-caption">{metric.hint}</p>
      ) : null}
    </div>
  );
  if (metric.href && metric.availability === "available") {
    return <Link href={metric.href}>{body}</Link>;
  }
  return body;
}

function Section({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="ds-section">
      <div className="ds-section-header">
        <div>
          <h2 className="type-md font-semibold text-[var(--text-primary)]">
            {title}
          </h2>
          {description ? (
            <p className="type-sm text-[var(--text-secondary)]">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EdgeGlobalDashboard() {
  const auth = useEdgeSession();
  const {
    me,
    workspaces,
    activeWorkspace,
    activeVerticalId,
    permissions,
    chromeMode,
  } = useEdgePlatform();

  const permissionKnown = permissions.length > 0;
  const allow = (perms: string[]) =>
    !permissionKnown || hasAnyEdgePermission(permissions, perms);

  const canProducts = allow(["platform:products:read", "platform:products:create"]);
  const canVerticals = allow(["platform:verticals:read", "platform:verticals:create"]);
  const canTenants = allow([
    "platform:tenant_management:search",
    "platform:tenant_management:analytics:read",
  ]);
  const canSubs = allow([
    "platform:subscriptions:read",
    "platform:subscriptions:read_analytics",
  ]);
  const canBilling = allow([
    "platform:billing:accounts:read",
    "platform:billing:invoices:read",
    "platform:billing:reports:read",
  ]);
  const canAcquisition = allow([
    "platform:acquisition:read",
    "platform:acquisition:manage",
  ]);
  const canSales = allow([
    "platform:sales:accounts:read",
    "platform:sales:analytics:read",
    "platform:sales:opportunities:read",
  ]);
  const canOps = allow([
    "platform:operations:overview:read",
    "platform:service_catalog:read",
  ]);
  const canAlerts = allow(["platform:operations:alerts:read"]);
  const canProv = allow(["platform:provisioning_requests:read"]);
  const canBackends = allow([
    "platform:backends:read",
    "platform:backends:manage",
  ]);
  const canRuntime = allow([
    "workspace:read",
    "platform:operations:overview:read",
    "platform:service_catalog:read",
  ]);
  const canWorkflow = allow([
    "platform:workflow:read",
    "platform:workflow_task:read",
  ]);
  const canExceptions = allow([
    "platform:operations:risks:read",
    "platform:operations:overview:read",
  ]);
  const canRevenue = allow(["platform:revenue:read"]);
  const canWorkHub = allow([
    "platform:workflow:read",
    "platform:workflow_task:read",
    "platform:operations:alerts:read",
    "platform:sales:accounts:read",
  ]);

  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  // Ecosystem-wide queries — do not pass activeVerticalId (Global Console scope).
  const productsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "products"],
    enabled: canProducts,
    queryFn: async () => {
      const { data, pagination } = await edgeApi.listProducts({ limit: 1 });
      return { count: pagination?.total ?? data?.length ?? 0 };
    },
  });

  const verticalsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "verticals"],
    enabled: canVerticals,
    queryFn: async () => {
      const all: Array<{ status?: string | null }> = [];
      let page = 1;
      let total = 0;
      const limit = 100;
      for (;;) {
        const { data, pagination } = await edgeApi.listVerticals(
          `page=${page}&limit=${limit}`,
        );
        const items = data ?? [];
        all.push(...items);
        total = pagination?.total ?? all.length;
        if (all.length >= total || items.length === 0 || page >= 20) break;
        page += 1;
      }
      return {
        count: total || all.length,
        byStatus: aggregateVerticalStatusCounts(all),
        scannedAll: all.length >= total || total === 0,
      };
    },
  });

  const tenantsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "tenants"],
    enabled: canTenants,
    queryFn: async () => {
      const res = await edgeApi.getTenantPortfolioAnalytics();
      return (
        unwrapData<TenantPortfolioMetrics>(res) ??
        (res as { data?: TenantPortfolioMetrics }).data ??
        null
      );
    },
  });

  const subsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "subscriptions"],
    enabled: canSubs,
    queryFn: () => edgeApi.getSubscriptionOverview(),
  });

  const billingQ = useQuery({
    queryKey: ["edge", "global-dashboard", "billing"],
    enabled: canBilling,
    queryFn: () => edgeApi.getBillingOverview(),
  });

  const salesQ = useQuery({
    queryKey: ["edge", "global-dashboard", "sales"],
    enabled: canSales,
    queryFn: () => edgeApi.getSalesOverview(),
  });

  const acquisitionQ = useQuery({
    queryKey: ["edge", "global-dashboard", "acquisition"],
    enabled: canAcquisition,
    queryFn: async () => {
      const res = await edgeApi.getAcquisitionOverview();
      return (
        unwrapData<AcquisitionOverview>(res) ??
        (res as { data?: AcquisitionOverview }).data ??
        null
      );
    },
  });

  const opsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "operations"],
    enabled: canOps,
    queryFn: async () => {
      const res = await edgeApi.getOperationsOverview();
      return (
        unwrapData<OperationsOverview>(res) ??
        (res as { data?: OperationsOverview }).data ??
        null
      );
    },
  });

  const alertsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "alerts"],
    enabled: canAlerts,
    queryFn: () => edgeApi.listOperationalAlerts({ limit: 6 }),
    refetchInterval: 60_000,
  });

  const provQ = useQuery({
    queryKey: ["edge", "global-dashboard", "provisioning-stats"],
    enabled: canProv,
    queryFn: () => edgeApi.getProvisioningRequestStats(),
  });

  const backendsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "backends"],
    enabled: canBackends,
    queryFn: async () => {
      const { data } = await edgeApi.listBackends();
      return data ?? [];
    },
  });

  const runtimeQ = useQuery({
    queryKey: ["edge", "runtime-status", "global"],
    enabled: canRuntime,
    queryFn: () => edgeApi.getRuntimeStatus(),
    refetchInterval: 15_000,
  });

  const workflowTasksQ = useQuery({
    queryKey: ["edge", "global-dashboard", "workflow-tasks-open"],
    enabled: canWorkflow,
    queryFn: () =>
      edgeApi.listWorkflowTasks({ status: "OPEN", limit: 5 }),
  });

  const exceptionsQ = useQuery({
    queryKey: ["edge", "global-dashboard", "exceptions-open"],
    enabled: canExceptions,
    queryFn: () =>
      edgeApi.listOperationalExceptions({ status: "OPEN", limit: 5 }),
  });

  const revenueQ = useQuery({
    queryKey: ["edge", "global-dashboard", "revenue"],
    enabled: canRevenue,
    queryFn: async () => {
      const res = await edgeApi.getRevenueOverview();
      return (
        unwrapData<RevenueOverview>(res) ??
        (res as { data?: RevenueOverview }).data ??
        null
      );
    },
  });

  const activeVertical =
    activeWorkspace?.vertical ??
    findWorkspaceOption(workspaces, activeVerticalId)?.vertical ??
    null;

  const subOverview = parseSubscriptionOverview(subsQ.data);
  const billingOverview = parseBillingOverview(billingQ.data);
  const salesOverview = parseSalesOverview(salesQ.data);
  const provStats = parseProvisioningStats(provQ.data);
  const runtime = unwrapRuntimeStatus(runtimeQ.data);
  const backendLifecycle = useMemo(
    () =>
      aggregateBackendLifecycleCounts(
        (backendsQ.data ?? []) as Array<{
          lifecycleStatus?: string | null;
          status?: string | null;
        }>,
      ),
    [backendsQ.data],
  );
  const openTaskTotal = unwrapListTotal(workflowTasksQ.data);
  const openExceptionTotal = unwrapListTotal(exceptionsQ.data);
  const ecosystemHealth = ecosystemHealthFromOps({
    availability: opsQ.data?.availability,
    activeAlerts: opsQ.data?.alerts?.activeCount,
    openIncidents: opsQ.data?.incidents?.openCount,
    majorIncidents: opsQ.data?.incidents?.majorCount,
  });

  const quickNav = useMemo(
    () =>
      filterQuickNav(
        EDGE_NAV_GROUPS.flatMap((g) => g.items),
        permissions,
        hasAnyEdgePermission,
      ).filter((i) => i.href !== "/edge"),
    [permissions],
  );

  const refreshAll = () => {
    void productsQ.refetch();
    void verticalsQ.refetch();
    void tenantsQ.refetch();
    void subsQ.refetch();
    void billingQ.refetch();
    void salesQ.refetch();
    void acquisitionQ.refetch();
    void opsQ.refetch();
    void alertsQ.refetch();
    void provQ.refetch();
    void backendsQ.refetch();
    void runtimeQ.refetch();
    void workflowTasksQ.refetch();
    void exceptionsQ.refetch();
    void revenueQ.refetch();
    setLastRefreshedAt(new Date());
  };

  const anyRefreshing =
    productsQ.isFetching ||
    verticalsQ.isFetching ||
    tenantsQ.isFetching ||
    subsQ.isFetching ||
    billingQ.isFetching ||
    salesQ.isFetching ||
    acquisitionQ.isFetching ||
    opsQ.isFetching ||
    alertsQ.isFetching ||
    provQ.isFetching ||
    backendsQ.isFetching ||
    runtimeQ.isFetching ||
    workflowTasksQ.isFetching ||
    exceptionsQ.isFetching ||
    revenueQ.isFetching;

  const dataFreshnessAt = useMemo(() => {
    const stamps = [
      productsQ.dataUpdatedAt,
      verticalsQ.dataUpdatedAt,
      tenantsQ.dataUpdatedAt,
      opsQ.dataUpdatedAt,
      subsQ.dataUpdatedAt,
      billingQ.dataUpdatedAt,
    ].filter((t): t is number => typeof t === "number" && t > 0);
    if (!stamps.length) return null;
    return new Date(Math.max(...stamps));
  }, [
    productsQ.dataUpdatedAt,
    verticalsQ.dataUpdatedAt,
    tenantsQ.dataUpdatedAt,
    opsQ.dataUpdatedAt,
    subsQ.dataUpdatedAt,
    billingQ.dataUpdatedAt,
  ]);

  const portfolioMetrics: DashboardMetric[] = [
    {
      key: "verticals",
      label: "Verticals",
      value: canVerticals
        ? verticalsQ.isError
          ? null
          : (verticalsQ.data?.count ?? null)
        : null,
      href: "/edge/verticals",
      availability: !canVerticals
        ? "forbidden"
        : verticalsQ.isLoading
          ? "loading"
          : verticalsQ.isError
            ? "unavailable"
            : "available",
      numeric: true,
      hint: "Ecosystem composition",
    },
    {
      key: "products",
      label: "Vertical catalog",
      value: canProducts
        ? productsQ.isError
          ? null
          : (productsQ.data?.count ?? null)
        : null,
      href: "/edge/catalog",
      availability: !canProducts
        ? "forbidden"
        : productsQ.isLoading
          ? "loading"
          : productsQ.isError
            ? "unavailable"
            : "available",
      numeric: true,
    },
    {
      key: "workspaces",
      label: "Accessible workspaces",
      value: workspaces.length,
      availability: "available",
      numeric: true,
      hint: "From bootstrap — not invented",
    },
    {
      key: "backends",
      label: "Business Backends",
      value: canBackends
        ? backendsQ.isError
          ? null
          : (backendsQ.data?.length ?? null)
        : null,
      href: "/edge/backends",
      availability: !canBackends
        ? "forbidden"
        : backendsQ.isLoading
          ? "loading"
          : backendsQ.isError
            ? "unavailable"
            : "available",
      numeric: true,
    },
  ];

  const tenantsAvailability = tenantsQ.isLoading
    ? "loading"
    : tenantsQ.isError || !tenantsQ.data
      ? "unavailable"
      : "available";

  const tenantMetrics: DashboardMetric[] = canTenants
    ? [
        {
          key: "tenants-total",
          label: "Tenants (ecosystem)",
          value: tenantsQ.data?.total ?? null,
          href: "/edge/tenants",
          availability: tenantsAvailability,
          numeric: true,
        },
        {
          key: "tenants-active",
          label: "Active tenants",
          value: tenantsQ.data?.active ?? null,
          href: "/edge/tenants",
          availability: tenantsAvailability,
          numeric: true,
        },
        {
          key: "tenants-prov",
          label: "Provisioning",
          value: tenantsQ.data?.provisioning ?? null,
          href: "/edge/provisioning-requests",
          availability: tenantsAvailability,
          numeric: true,
        },
        {
          key: "tenants-attn",
          label: "Needs attention",
          value: tenantsQ.data
            ? tenantsQ.data.pendingReview +
              tenantsQ.data.exceptionsActive +
              tenantsQ.data.degraded
            : null,
          href: "/edge/tenants",
          availability: tenantsAvailability,
          numeric: true,
          hint: "Pending review + exceptions + degraded",
        },
      ]
    : [];

  const alertItems = normalizeOperationalAlerts(alertsQ.data, 6);

  const coreLoading =
    (canProducts && productsQ.isLoading) ||
    (canVerticals && verticalsQ.isLoading);
  const coreError =
    (canProducts && productsQ.isError && !productsQ.data) ||
    (canVerticals && verticalsQ.isError && !verticalsQ.data);

  return (
    <div className="ds-page">
      <EdgeContextModeBanner domainLabel="Global Console" />

      <PageHeader
        title="Ecosystem"
        description="Global Ecosystem Command Center — cross-vertical oversight of the Okapi Edge control plane. Metrics come from authoritative domain APIs; unavailable ≠ 0."
        status={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={chromeMode === "workspace" ? "primary" : "neutral"}
              label={
                chromeMode === "workspace"
                  ? `Workspace session · metrics remain global`
                  : "Global scope"
              }
            />
            {canOps && !opsQ.isLoading ? (
              <StatusBadge
                tone={ecosystemHealth.tone}
                label={ecosystemHealth.label}
              />
            ) : null}
            {lastRefreshedAt ? (
              <span className="type-caption text-[var(--text-muted)]">
                Refreshed {lastRefreshedAt.toLocaleTimeString()}
              </span>
            ) : dataFreshnessAt ? (
              <span className="type-caption text-[var(--text-muted)]">
                Data as of {dataFreshnessAt.toLocaleTimeString()}
              </span>
            ) : null}
          </div>
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={refreshAll}
              disabled={anyRefreshing}
              data-testid="edge-global-dashboard-refresh"
            >
              <RefreshCw
                className={cn("size-4", anyRefreshing && "animate-spin")}
              />
              Refresh
            </Button>
            {canWorkHub ? (
              <Button asChild variant="outline">
                <Link href="/edge/work">
                  <Inbox className="size-4" />
                  Work Hub
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/edge/verticals">
                <Building2 className="size-4" />
                Portfolio
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/edge/operations">
                <Activity className="size-4" />
                Operations
              </Link>
            </Button>
            {canProducts ? (
              <Button asChild>
                <Link href="/edge/catalog/new">
                  <Package className="size-4" />
                  New product
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      {chromeMode === "workspace" ? (
        <Card>
          <CardBody className="type-sm text-[var(--text-secondary)]">
            You have an active vertical workspace session. Dashboard metrics below
            remain <strong className="text-[var(--text-primary)]">ecosystem-wide</strong>{" "}
            (Global Console). Open{" "}
            <Link href="/edge/workspace" className="text-[var(--primary)] underline">
              Workspace overview
            </Link>{" "}
            for product-scoped management.
          </CardBody>
        </Card>
      ) : null}

      {coreLoading ? <EdgeLoadingState label="Loading ecosystem overview…" /> : null}
      {coreError ? (
        <EdgeErrorState
          description="Could not load core portfolio counts."
          onRetry={() => {
            void productsQ.refetch();
            void verticalsQ.refetch();
          }}
        />
      ) : null}

      <Section
        title="Ecosystem health"
        description="Operational availability is independent of commercial readiness and catalog publication."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href="/edge/operations">Investigate</Link>
          </Button>
        }
      >
        <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Platform availability</p>
            <p className="mt-1 type-md font-semibold">
              {!canOps
                ? "—"
                : opsQ.isLoading
                  ? "…"
                  : opsQ.isError || !opsQ.data
                    ? "Unavailable"
                    : opsQ.data.availability}
            </p>
            <p className="type-caption">From operations overview</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Active alerts</p>
            <p className="mt-1 type-md font-semibold tabular-nums">
              {!canOps
                ? "—"
                : opsQ.isLoading
                  ? "…"
                  : opsQ.isError || !opsQ.data
                    ? "Unavailable"
                    : (opsQ.data.alerts?.activeCount ?? "—")}
            </p>
            <p className="type-caption">Not inferred from UI success</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Open incidents</p>
            <p className="mt-1 type-md font-semibold tabular-nums">
              {!canOps
                ? "—"
                : opsQ.isLoading
                  ? "…"
                  : opsQ.isError || !opsQ.data
                    ? "Unavailable"
                    : (opsQ.data.incidents?.openCount ?? "—")}
            </p>
            <p className="type-caption">
              Major:{" "}
              {opsQ.data?.incidents?.majorCount ?? (canOps ? "—" : "—")}
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Business Backend runtime</p>
            <p className="mt-1 type-md font-semibold">
              {!canRuntime
                ? "—"
                : runtimeQ.isLoading
                  ? "…"
                  : runtimeQ.isError || !runtime
                    ? "Unavailable"
                    : runtime.businessBackend.status}
            </p>
            <p className="type-caption">Reachable ≠ certified</p>
          </div>
        </div>
      </Section>

      <Section
        title="Vertical portfolio"
        description="Portfolio composition and registry footprint."
      >
        <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
          {portfolioMetrics.map((m) => (
            <MetricLink key={m.key} metric={m} />
          ))}
        </div>
        {verticalsQ.data && Object.keys(verticalsQ.data.byStatus).length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {Object.entries(verticalsQ.data.byStatus).map(([status, count]) => (
              <StatusBadge
                key={status}
                status={status}
                label={`${status}: ${count}`}
              />
            ))}
            <span className="type-caption self-center">
              {verticalsQ.data.scannedAll
                ? `Status distribution across ${verticalsQ.data.count} verticals.`
                : `Partial scan (${Object.values(verticalsQ.data.byStatus).reduce((a, b) => a + b, 0)} of ${verticalsQ.data.count}) — capped at 20 pages.`}
            </span>
          </div>
        ) : null}
      </Section>

      {tenantMetrics.length > 0 ? (
        <Section
          title="Tenant ecosystem"
          description="Cross-vertical tenant portfolio analytics."
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/edge/tenants">Open tenants</Link>
            </Button>
          }
        >
          <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
            {tenantMetrics.map((m) => (
              <MetricLink key={m.key} metric={m} />
            ))}
          </div>
        </Section>
      ) : null}

      <Section
        title="Commercial oversight"
        description="Ecosystem-level commercial indicators — Vertical Workspaces remain systems of record."
      >
        <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
          {canSubs ? (
            <>
              <KpiCard
                label="Subscriptions (total)"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subOverview ? (
                    <span className="text-[var(--text-muted)]">Unavailable</span>
                  ) : (
                    <NumberValue value={subOverview.total ?? null} />
                  )
                }
                hint="From subscription overview API"
              />
              <KpiCard
                label="Active subscriptions"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subOverview ? (
                    <span className="text-[var(--text-muted)]">Unavailable</span>
                  ) : (
                    <NumberValue value={subOverview.active ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/subscriptions" className="text-[var(--primary)]">
                    Open subscriptions
                  </Link>
                }
              />
            </>
          ) : null}
          {canBilling ? (
            <KpiCard
              label="Open invoices"
              value={
                billingQ.isLoading ? (
                  "…"
                ) : billingQ.isError || !billingOverview ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : (
                  <NumberValue
                    value={
                      billingOverview.openInvoices ??
                      billingOverview.invoiceCount ??
                      null
                    }
                  />
                )
              }
              hint={
                <Link href="/edge/billing" className="text-[var(--primary)]">
                  Open billing
                </Link>
              }
            />
          ) : null}
          {canAcquisition ? (
            <KpiCard
              label="Acquisition · open applications"
              value={
                acquisitionQ.isLoading ? (
                  "…"
                ) : acquisitionQ.isError || !acquisitionQ.data ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : (
                  <NumberValue value={acquisitionQ.data.applicationsOpen ?? null} />
                )
              }
              hint={
                <Link href="/edge/acquisition" className="text-[var(--primary)]">
                  Open acquisition
                </Link>
              }
            />
          ) : null}
          {canSales ? (
            <KpiCard
              label="Customers & accounts"
              value={
                salesQ.isLoading ? (
                  "…"
                ) : salesQ.isError || !salesOverview ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : (
                  <NumberValue value={salesOverview.accountsTotal ?? null} />
                )
              }
              hint={
                <Link href="/edge/customers" className="text-[var(--primary)]">
                  Open customers module
                </Link>
              }
            />
          ) : null}
          {canRevenue ? (
            <KpiCard
              label="Revenue overview"
              value={
                revenueQ.isLoading ? (
                  "…"
                ) : revenueQ.isError || !revenueQ.data ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : String(revenueQ.data.availability).toUpperCase() ===
                  "UNAVAILABLE" ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : (
                  <span className="type-sm font-semibold">
                    {String(revenueQ.data.availability)}
                  </span>
                )
              }
              hint={
                <Link href="/edge/revenue" className="text-[var(--primary)]">
                  Open revenue (P11) — no invented rollups
                </Link>
              }
            />
          ) : null}
          {!canSubs &&
          !canBilling &&
          !canSales &&
          !canAcquisition &&
          !canRevenue ? (
            <p className="type-sm text-[var(--text-muted)]">
              No commercial overview permissions for this administrator.
            </p>
          ) : null}
        </div>
      </Section>

      <Section
        title="Provisioning & backends"
        description="Technical lifecycle governance across the ecosystem."
      >
        <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Provisioning requests"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/edge/provisioning-requests">Queue</Link>
                </Button>
              }
            />
            <CardBody>
              {!canProv ? (
                <p className="type-sm text-[var(--text-muted)]">No permission.</p>
              ) : provQ.isLoading ? (
                <p className="type-sm text-[var(--text-muted)]">Loading…</p>
              ) : provQ.isError || !provStats ? (
                <p className="type-sm text-[var(--text-muted)]">Unavailable</p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="type-overline">Total</p>
                    <p className="tabular-nums type-md font-semibold">
                      {provStats.total}
                    </p>
                  </div>
                  <div>
                    <p className="type-overline">Requested</p>
                    <p className="tabular-nums type-md font-semibold">
                      {provStats.requested}
                    </p>
                  </div>
                  <div>
                    <p className="type-overline">Failed</p>
                    <p className="tabular-nums type-md font-semibold text-[var(--danger)]">
                      {provStats.failed}
                    </p>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Business Backend connectivity"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/edge/backends">Registry</Link>
                </Button>
              }
            />
            <CardBody className="space-y-2">
              {!canRuntime && !canBackends ? (
                <p className="type-sm text-[var(--text-muted)]">No permission.</p>
              ) : (
                <>
                  {canRuntime ? (
                    <div className="flex items-center gap-2">
                      <Cable className="size-4 text-[var(--text-muted)]" />
                      <span className="type-sm">
                        Platform BB:{" "}
                        {runtimeQ.isLoading
                          ? "…"
                          : runtimeQ.isError || !runtime
                            ? "Unavailable"
                            : runtime.businessBackend.status}
                      </span>
                      {runtime ? (
                        <StatusBadge status={runtime.businessBackend.status} />
                      ) : null}
                    </div>
                  ) : null}
                  {canBackends ? (
                    <>
                      <p className="type-sm text-[var(--text-secondary)]">
                        Registered backends:{" "}
                        <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                          {backendsQ.isError
                            ? "Unavailable"
                            : (backendsQ.data?.length ?? "…")}
                        </span>
                      </p>
                      {Object.keys(backendLifecycle).length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(backendLifecycle).map(
                            ([status, count]) => (
                              <StatusBadge
                                key={status}
                                status={status}
                                label={`${status}: ${count}`}
                              />
                            ),
                          )}
                        </div>
                      ) : null}
                      <p className="type-caption">
                        Lifecycle registry status — not live connectivity.
                      </p>
                    </>
                  ) : null}
                  <Button asChild variant="outline" size="sm">
                    <Link href="/edge/provisioning/product-controls">
                      <ServerCog className="size-4" />
                      Product Control
                    </Link>
                  </Button>
                </>
              )}
            </CardBody>
          </Card>
        </div>
      </Section>

      <Section
        title="Platform operations"
        description="Operational health and attention items."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href="/edge/operations">Operations center</Link>
          </Button>
        }
      >
        <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
          <Card>
            <CardHeader title="Health summary" />
            <CardBody className="space-y-2 type-sm">
              {!canOps ? (
                <p className="text-[var(--text-muted)]">No operations permission.</p>
              ) : opsQ.isLoading ? (
                <p className="text-[var(--text-muted)]">Loading…</p>
              ) : opsQ.isError || !opsQ.data ? (
                <p className="text-[var(--text-muted)]">Unavailable</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={opsQ.data.availability} />
                    <span>
                      Services:{" "}
                      <span className="tabular-nums font-semibold">
                        {opsQ.data.catalog?.totalServices ?? "—"}
                      </span>
                    </span>
                  </div>
                  <p>
                    Alerts active:{" "}
                    <span className="tabular-nums font-semibold">
                      {opsQ.data.alerts?.activeCount ?? "—"}
                    </span>{" "}
                    · Incidents open:{" "}
                    <span className="tabular-nums font-semibold">
                      {opsQ.data.incidents?.openCount ?? "—"}
                    </span>
                    {(opsQ.data.incidents?.majorCount ?? 0) > 0 ? (
                      <span className="text-[var(--danger)]">
                        {" "}
                        ({opsQ.data.incidents?.majorCount} major)
                      </span>
                    ) : null}
                  </p>
                  {opsQ.data.note ? (
                    <p className="type-caption">{opsQ.data.note}</p>
                  ) : null}
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Attention"
              action={
                canAlerts ? (
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/edge/operations">All alerts</Link>
                  </Button>
                ) : null
              }
            />
            <CardBody>
              {!canAlerts ? (
                <p className="type-sm text-[var(--text-muted)]">
                  No alert permission.
                </p>
              ) : alertsQ.isLoading ? (
                <p className="type-sm text-[var(--text-muted)]">Loading alerts…</p>
              ) : alertsQ.isError ? (
                <p className="type-sm text-[var(--text-muted)]">Unavailable</p>
              ) : alertItems.length === 0 ? (
                <p className="type-sm text-[var(--text-muted)]">
                  No open alerts returned.
                </p>
              ) : (
                <ul className="space-y-2">
                  {alertItems.map((a) => (
                    <li key={a.id}>
                      <Link
                        href={resolveOperationalAlertHref(a)}
                        className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 py-2 hover:bg-[var(--surface-muted)]"
                      >
                        <TriangleAlert
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            a.severity === "CRITICAL" || a.severity === "HIGH"
                              ? "text-[var(--danger)]"
                              : "text-[var(--warning)]",
                          )}
                        />
                        <span className="min-w-0">
                          <span className="block truncate type-sm font-medium">
                            {a.title}
                          </span>
                          <span className="type-caption">
                            {a.severity}
                            {a.status ? ` · ${a.status}` : ""}
                            {a.incidentId ? " · linked incident" : ""}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </Section>

      {(canWorkflow || canExceptions || canWorkHub) && (
        <Section
          title="Work Hub & workflows"
          description="Global workflow attention — details and execution live in Work Hub (UX-05)."
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/edge/work">Open Work Hub</Link>
            </Button>
          }
        >
          <div className="grid gap-[var(--space-4)] sm:grid-cols-3">
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
              <p className="type-overline">Open workflow tasks</p>
              <p className="mt-1 type-md font-semibold tabular-nums">
                {!canWorkflow
                  ? "—"
                  : workflowTasksQ.isLoading
                    ? "…"
                    : workflowTasksQ.isError
                      ? "Unavailable"
                      : (openTaskTotal ?? "—")}
              </p>
              <Link
                href="/edge/work?section=actions"
                className="type-caption text-[var(--primary)]"
              >
                Actions center
              </Link>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
              <p className="type-overline">Open exceptions</p>
              <p className="mt-1 type-md font-semibold tabular-nums">
                {!canExceptions
                  ? "—"
                  : exceptionsQ.isLoading
                    ? "…"
                    : exceptionsQ.isError
                      ? "Unavailable"
                      : (openExceptionTotal ?? "—")}
              </p>
              <Link
                href="/edge/work?section=exceptions"
                className="type-caption text-[var(--primary)]"
              >
                Exception center
              </Link>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
              <p className="type-overline">Ops alerts (sample)</p>
              <p className="mt-1 type-md font-semibold tabular-nums">
                {!canAlerts
                  ? "—"
                  : alertsQ.isLoading
                    ? "…"
                    : alertsQ.isError
                      ? "Unavailable"
                      : alertItems.length}
              </p>
              <Link
                href="/edge/operations"
                className="type-caption text-[var(--primary)]"
              >
                Operations
              </Link>
            </div>
          </div>
        </Section>
      )}

      <Section
        title="Command navigation"
        description="Permission-aware destinations from the Edge nav registry — not a parallel route map."
      >
        <div className="flex flex-wrap gap-2">
          {quickNav.slice(0, 18).map((item) => (
            <Button key={item.href + item.label} asChild variant="outline" size="sm">
              <Link href={item.href} title={item.description}>
                {item.label}
              </Link>
            </Button>
          ))}
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/customers">
              <ShoppingBag className="size-4" />
              Customers
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/revenue">
              <CreditCard className="size-4" />
              Revenue
            </Link>
          </Button>
        </div>
        <p className="type-caption">
          Signed in as{" "}
          {me?.displayName ?? auth.user?.name ?? auth.user?.email ?? "—"}
        </p>
      </Section>
    </div>
  );
}
