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
  Inbox,
  Package,
  RefreshCw,
  ServerCog,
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
import {
  EDGE_DOMAINS,
  edgeDomainHref,
  edgeDomainItems,
} from "@/lib/edge/nav-registry";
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

  const areas = useMemo(
    () =>
      EDGE_DOMAINS.filter(
        (domain) =>
          filterQuickNav(edgeDomainItems(domain), permissions, hasAnyEdgePermission)
            .length > 0,
      ),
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
      label: "Verticales",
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
      hint: "Composition de l’écosystème",
    },
    {
      key: "products",
      label: "Catalogue des verticales",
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
      label: "Espaces accessibles",
      value: workspaces.length,
      availability: "available",
      numeric: true,
      hint: "Espaces que vous pouvez ouvrir",
    },
    {
      key: "backends",
      label: "Backends métier",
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
          label: "Locataires (écosystème)",
          value: tenantsQ.data?.total ?? null,
          href: "/edge/tenants",
          availability: tenantsAvailability,
          numeric: true,
        },
        {
          key: "tenants-active",
          label: "Locataires actifs",
          value: tenantsQ.data?.active ?? null,
          href: "/edge/tenants",
          availability: tenantsAvailability,
          numeric: true,
        },
        {
          key: "tenants-prov",
          label: "Provisionnement",
          value: tenantsQ.data?.provisioning ?? null,
          href: "/edge/provisioning-requests",
          availability: tenantsAvailability,
          numeric: true,
        },
        {
          key: "tenants-attn",
          label: "À traiter",
          value: tenantsQ.data
            ? tenantsQ.data.pendingReview +
              tenantsQ.data.exceptionsActive +
              tenantsQ.data.degraded
            : null,
          href: "/edge/tenants",
          availability: tenantsAvailability,
          numeric: true,
          hint: "En attente de revue + exceptions + dégradés",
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
      <EdgeContextModeBanner domainLabel="Console globale" />

      <PageHeader
        title="Écosystème"
        description="Santé, portefeuille et activité de toutes les verticales. Un chiffre qui ne peut pas être chargé est affiché comme indisponible, jamais comme zéro."
        status={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={chromeMode === "workspace" ? "primary" : "neutral"}
              label={
                chromeMode === "workspace"
                  ? `Session d’espace · les métriques restent globales`
                  : "Périmètre global"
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
                Actualisé {lastRefreshedAt.toLocaleTimeString()}
              </span>
            ) : dataFreshnessAt ? (
              <span className="type-caption text-[var(--text-muted)]">
                Données au {dataFreshnessAt.toLocaleTimeString()}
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
              Actualiser
            </Button>
            {canWorkHub ? (
              <Button asChild variant="outline">
                <Link href="/edge/work">
                  <Inbox className="size-4" />
                  Centre de tâches
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/edge/verticals">
                <Building2 className="size-4" />
                Portefeuille
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/edge/operations">
                <Activity className="size-4" />
                Opérations
              </Link>
            </Button>
            {canProducts ? (
              <Button asChild>
                <Link href="/edge/catalog/new">
                  <Package className="size-4" />
                  Nouveau produit
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      {chromeMode === "workspace" ? (
        <Card>
          <CardBody className="type-sm text-[var(--text-secondary)]">
            Une session d’espace de verticale est active. Les métriques ci-dessous restent <strong className="text-[var(--text-primary)]">à l’échelle de l’écosystème</strong>{" "}
            (console globale). Ouvrez{" "}
            <Link href="/edge/workspace" className="text-[var(--primary)] underline">
              Vue d’ensemble de l’espace
            </Link>{" "}
            pour une gestion limitée au produit.
          </CardBody>
        </Card>
      ) : null}

      {coreLoading ? <EdgeLoadingState label="Chargement de la vue d’ensemble de l’écosystème…" /> : null}
      {coreError ? (
        <EdgeErrorState
          description="Impossible de charger les chiffres principaux du portefeuille."
          onRetry={() => {
            void productsQ.refetch();
            void verticalsQ.refetch();
          }}
        />
      ) : null}

      <Section
        title="Santé de l’écosystème"
        description="La disponibilité opérationnelle est indépendante de la préparation commerciale et de la publication au catalogue."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href="/edge/operations">Analyser</Link>
          </Button>
        }
      >
        <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Disponibilité de la plateforme</p>
            <p className="mt-1 type-md font-semibold">
              {!canOps
                ? "—"
                : opsQ.isLoading
                  ? "…"
                  : opsQ.isError || !opsQ.data
                    ? "Indisponible"
                    : opsQ.data.availability}
            </p>
            <p className="type-caption">Issu de la vue d’ensemble des opérations</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Alertes actives</p>
            <p className="mt-1 type-md font-semibold tabular-nums">
              {!canOps
                ? "—"
                : opsQ.isLoading
                  ? "…"
                  : opsQ.isError || !opsQ.data
                    ? "Indisponible"
                    : (opsQ.data.alerts?.activeCount ?? "—")}
            </p>
            <p className="type-caption">Remontées par la supervision</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Incidents ouverts</p>
            <p className="mt-1 type-md font-semibold tabular-nums">
              {!canOps
                ? "—"
                : opsQ.isLoading
                  ? "…"
                  : opsQ.isError || !opsQ.data
                    ? "Indisponible"
                    : (opsQ.data.incidents?.openCount ?? "—")}
            </p>
            <p className="type-caption">
              Majeurs :{" "}
              {opsQ.data?.incidents?.majorCount ?? (canOps ? "—" : "—")}
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-overline">Exécution des backends métier</p>
            <p className="mt-1 type-md font-semibold">
              {!canRuntime
                ? "—"
                : runtimeQ.isLoading
                  ? "…"
                  : runtimeQ.isError || !runtime
                    ? "Indisponible"
                    : runtime.businessBackend.status}
            </p>
            <p className="type-caption">Joignables ; la certification est vérifiée à part</p>
          </div>
        </div>
      </Section>

      <Section
        title="Portefeuille de verticales"
        description="Verticales, catalogue et backends métier connectés."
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
                ? `Répartition des statuts sur ${verticalsQ.data.count} verticales.`
                : `Analyse partielle (${Object.values(verticalsQ.data.byStatus).reduce((a, b) => a + b, 0)} sur ${verticalsQ.data.count}) — limité à 20 pages.`}
            </span>
          </div>
        ) : null}
      </Section>

      {tenantMetrics.length > 0 ? (
        <Section
          title="Écosystème des locataires"
          description="Analytique du portefeuille de locataires, toutes verticales confondues."
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/edge/tenants">Ouvrir les locataires</Link>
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
        title="Supervision commerciale"
        description="Indicateurs commerciaux à l’échelle de l’écosystème — les espaces de verticale restent les systèmes de référence."
      >
        <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
          {canSubs ? (
            <>
              <KpiCard
                label="Abonnements (total)"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subOverview ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : (
                    <NumberValue value={subOverview.total ?? null} />
                  )
                }
                hint="Tous les abonnements"
              />
              <KpiCard
                label="Abonnements actifs"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subOverview ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : (
                    <NumberValue value={subOverview.active ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/subscriptions" className="text-[var(--primary)]">
                    Ouvrir les abonnements
                  </Link>
                }
              />
            </>
          ) : null}
          {canBilling ? (
            <KpiCard
              label="Factures ouvertes"
              value={
                billingQ.isLoading ? (
                  "…"
                ) : billingQ.isError || !billingOverview ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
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
                  Ouvrir la facturation
                </Link>
              }
            />
          ) : null}
          {canAcquisition ? (
            <KpiCard
              label="Acquisition · candidatures ouvertes"
              value={
                acquisitionQ.isLoading ? (
                  "…"
                ) : acquisitionQ.isError || !acquisitionQ.data ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  <NumberValue value={acquisitionQ.data.applicationsOpen ?? null} />
                )
              }
              hint={
                <Link href="/edge/acquisition" className="text-[var(--primary)]">
                  Ouvrir l’acquisition
                </Link>
              }
            />
          ) : null}
          {canSales ? (
            <KpiCard
              label="Clients et comptes"
              value={
                salesQ.isLoading ? (
                  "…"
                ) : salesQ.isError || !salesOverview ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  <NumberValue value={salesOverview.accountsTotal ?? null} />
                )
              }
              hint={
                <Link href="/edge/customers" className="text-[var(--primary)]">
                  Ouvrir le module clients
                </Link>
              }
            />
          ) : null}
          {canRevenue ? (
            <KpiCard
              label="Vue d’ensemble des revenus"
              value={
                revenueQ.isLoading ? (
                  "…"
                ) : revenueQ.isError || !revenueQ.data ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : String(revenueQ.data.availability).toUpperCase() ===
                  "UNAVAILABLE" ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  <span className="type-sm font-semibold">
                    {String(revenueQ.data.availability)}
                  </span>
                )
              }
              hint={
                <Link href="/edge/revenue" className="text-[var(--primary)]">
                  Ouvrir les revenus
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
              Aucune permission sur la vue d’ensemble commerciale pour cet administrateur.
            </p>
          ) : null}
        </div>
      </Section>

      <Section
        title="Provisionnement et backends"
        description="Gouvernance du cycle de vie technique dans tout l’écosystème."
      >
        <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Demandes de provisionnement"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/edge/provisioning-requests">File</Link>
                </Button>
              }
            />
            <CardBody>
              {!canProv ? (
                <p className="type-sm text-[var(--text-muted)]">Aucune permission.</p>
              ) : provQ.isLoading ? (
                <p className="type-sm text-[var(--text-muted)]">Chargement…</p>
              ) : provQ.isError || !provStats ? (
                <p className="type-sm text-[var(--text-muted)]">Indisponible</p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="type-overline">Total</p>
                    <p className="tabular-nums type-md font-semibold">
                      {provStats.total}
                    </p>
                  </div>
                  <div>
                    <p className="type-overline">Demandé</p>
                    <p className="tabular-nums type-md font-semibold">
                      {provStats.requested}
                    </p>
                  </div>
                  <div>
                    <p className="type-overline">Échec</p>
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
              title="Connectivité des backends métier"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/edge/backends">Registre</Link>
                </Button>
              }
            />
            <CardBody className="space-y-2">
              {!canRuntime && !canBackends ? (
                <p className="type-sm text-[var(--text-muted)]">Aucune permission.</p>
              ) : (
                <>
                  {canRuntime ? (
                    <div className="flex items-center gap-2">
                      <Cable className="size-4 text-[var(--text-muted)]" />
                      <span className="type-sm">
                        BB de la plateforme :{" "}
                        {runtimeQ.isLoading
                          ? "…"
                          : runtimeQ.isError || !runtime
                            ? "Indisponible"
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
                        Backends enregistrés :{" "}
                        <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                          {backendsQ.isError
                            ? "Indisponible"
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
                        État d’enregistrement ; la connectivité se vérifie dans Contrôle produit.
                      </p>
                    </>
                  ) : null}
                  <Button asChild variant="outline" size="sm">
                    <Link href="/edge/provisioning/product-controls">
                      <ServerCog className="size-4" />
                      Contrôle produit
                    </Link>
                  </Button>
                </>
              )}
            </CardBody>
          </Card>
        </div>
      </Section>

      <Section
        title="Opérations de la plateforme"
        description="Santé opérationnelle et points d’attention."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href="/edge/operations">Centre des opérations</Link>
          </Button>
        }
      >
        <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
          <Card>
            <CardHeader title="Résumé de santé" />
            <CardBody className="space-y-2 type-sm">
              {!canOps ? (
                <p className="text-[var(--text-muted)]">Aucune permission sur les opérations.</p>
              ) : opsQ.isLoading ? (
                <p className="text-[var(--text-muted)]">Chargement…</p>
              ) : opsQ.isError || !opsQ.data ? (
                <p className="text-[var(--text-muted)]">Indisponible</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={opsQ.data.availability} />
                    <span>
                      Services :{" "}
                      <span className="tabular-nums font-semibold">
                        {opsQ.data.catalog?.totalServices ?? "—"}
                      </span>
                    </span>
                  </div>
                  <p>
                    Alertes actives :{" "}
                    <span className="tabular-nums font-semibold">
                      {opsQ.data.alerts?.activeCount ?? "—"}
                    </span>{" "}
                    · Incidents ouverts :{" "}
                    <span className="tabular-nums font-semibold">
                      {opsQ.data.incidents?.openCount ?? "—"}
                    </span>
                    {(opsQ.data.incidents?.majorCount ?? 0) > 0 ? (
                      <span className="text-[var(--danger)]">
                        {" "}
                        ({opsQ.data.incidents?.majorCount} majeurs)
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
                    <Link href="/edge/operations">Toutes les alertes</Link>
                  </Button>
                ) : null
              }
            />
            <CardBody>
              {!canAlerts ? (
                <p className="type-sm text-[var(--text-muted)]">
                  Aucune permission sur les alertes.
                </p>
              ) : alertsQ.isLoading ? (
                <p className="type-sm text-[var(--text-muted)]">Chargement des alertes…</p>
              ) : alertsQ.isError ? (
                <p className="type-sm text-[var(--text-muted)]">Indisponible</p>
              ) : alertItems.length === 0 ? (
                <p className="type-sm text-[var(--text-muted)]">
                  Aucune alerte ouverte renvoyée.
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
                            {a.incidentId ? " · incident lié" : ""}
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
          title="Centre de tâches et workflows"
          description="Tâches et workflows à traiter. Ouvrez le centre de tâches pour agir."
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/edge/work">Ouvrir le centre de tâches</Link>
            </Button>
          }
        >
          <div className="grid gap-[var(--space-4)] sm:grid-cols-3">
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
              <p className="type-overline">Tâches de workflow ouvertes</p>
              <p className="mt-1 type-md font-semibold tabular-nums">
                {!canWorkflow
                  ? "—"
                  : workflowTasksQ.isLoading
                    ? "…"
                    : workflowTasksQ.isError
                      ? "Indisponible"
                      : (openTaskTotal ?? "—")}
              </p>
              <Link
                href="/edge/work?section=actions"
                className="type-caption text-[var(--primary)]"
              >
                Centre d’actions
              </Link>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
              <p className="type-overline">Exceptions ouvertes</p>
              <p className="mt-1 type-md font-semibold tabular-nums">
                {!canExceptions
                  ? "—"
                  : exceptionsQ.isLoading
                    ? "…"
                    : exceptionsQ.isError
                      ? "Indisponible"
                      : (openExceptionTotal ?? "—")}
              </p>
              <Link
                href="/edge/work?section=exceptions"
                className="type-caption text-[var(--primary)]"
              >
                Centre des exceptions
              </Link>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
              <p className="type-overline">Alertes opérationnelles (échantillon)</p>
              <p className="mt-1 type-md font-semibold tabular-nums">
                {!canAlerts
                  ? "—"
                  : alertsQ.isLoading
                    ? "…"
                    : alertsQ.isError
                      ? "Indisponible"
                      : alertItems.length}
              </p>
              <Link
                href="/edge/operations"
                className="type-caption text-[var(--primary)]"
              >
                Opérations
              </Link>
            </div>
          </div>
        </Section>
      )}

      <Section
        title="Domaines de gestion"
        description="Chaque domaine regroupe une responsabilité du début à la fin. Ouvrez un domaine pour voir son parcours."
      >
        <div className="grid gap-[var(--space-3)] md:grid-cols-2 xl:grid-cols-3">
          {areas.map((domain) => {
            const Icon = domain.icon;
            return (
              <Link
                key={domain.id}
                href={edgeDomainHref(domain.id)}
                className="group flex cursor-pointer items-start gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                data-testid={`area-${domain.id}`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary-soft)] text-[var(--primary)]">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block type-sm font-semibold text-[var(--text-primary)]">
                    {domain.title}
                  </span>
                  <span className="mt-0.5 block type-xs text-[var(--text-secondary)]">
                    {domain.steps.map((step) => step.title).join(" → ")}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
        <p className="type-caption">
          Connecté en tant que{" "}
          {me?.displayName ?? auth.user?.name ?? auth.user?.email ?? "—"}
        </p>
      </Section>
    </div>
  );
}
