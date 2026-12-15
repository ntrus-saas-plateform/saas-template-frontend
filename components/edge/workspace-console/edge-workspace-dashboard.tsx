"use client";

/**
 * UX-04 — Vertical/Product Workspace dashboard.
 * All metrics are scoped to the confirmed activeVerticalId — never invent values.
 */
import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Building2,
  CreditCard,
  Package,
  RefreshCw,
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
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { unwrapRuntimeStatus } from "@/components/edge/status/runtime-status";
import { edgeApi } from "@/lib/api/edge";
import { resolveOperationalAlertHref } from "@/lib/edge/alert-deep-link";
import {
  metricDisplay,
  normalizeOperationalAlerts,
  parseBillingOverview,
  parseProvisioningStats,
  parseSalesOverview,
  parseSubscriptionOverview,
  unwrapData,
  type DashboardMetric,
} from "@/lib/edge/global-dashboard";
import { findWorkspaceOption } from "@/lib/edge/resolve-active-vertical";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { useToast } from "@/components/feedback/toast";
import { cn } from "@/lib/utils";
import type { OperationsOverview } from "@/types/edge-platform-operations";
import type { TenantPortfolioMetrics } from "@/types/edge-tenant-management";
import type { AcquisitionOverview } from "@/types/edge-acquisition";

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

export function EdgeWorkspaceDashboard({
  domainLinks,
}: {
  /** Optional management domain tiles rendered below KPIs */
  domainLinks?: ReactNode;
}) {
  const toast = useToast();
  const {
    workspaces,
    activeWorkspace,
    activeVerticalId,
    permissions,
    chromeMode,
    exitWorkspace,
    isContextSwitching,
  } = useEdgePlatform();

  const vertical =
    activeWorkspace?.vertical ??
    findWorkspaceOption(workspaces, activeVerticalId)?.vertical ??
    null;

  const verticalId = activeVerticalId ?? vertical?.id ?? null;

  const permissionKnown = permissions.length > 0;
  const allow = (perms: string[]) =>
    !permissionKnown || hasAnyEdgePermission(permissions, perms);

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
  const canSales = allow([
    "platform:sales:accounts:read",
    "platform:sales:analytics:read",
    "platform:sales:opportunities:read",
  ]);
  const canAcquisition = allow([
    "platform:acquisition:read",
    "platform:acquisition:manage",
  ]);
  const canOps = allow([
    "platform:operations:overview:read",
    "platform:service_catalog:read",
  ]);
  const canAlerts = allow(["platform:operations:alerts:read"]);
  const canProv = allow(["platform:provisioning_requests:read"]);
  const canRuntime = allow([
    "workspace:read",
    "platform:operations:overview:read",
    "platform:service_catalog:read",
  ]);
  const canRevenue = allow([
    "platform:revenue:read",
    "platform:business:read",
  ]);

  const scoped = Boolean(verticalId);

  const tenantsQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "tenants", verticalId],
    enabled: scoped && canTenants,
    queryFn: async () => {
      const res = await edgeApi.getTenantPortfolioAnalytics({
        verticalId: verticalId!,
      });
      return (
        unwrapData<TenantPortfolioMetrics>(res) ??
        (res as { data?: TenantPortfolioMetrics }).data ??
        null
      );
    },
  });

  const subsQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "subscriptions", verticalId],
    enabled: scoped && canSubs,
    queryFn: () =>
      edgeApi.getSubscriptionOverview({ verticalId: verticalId! }),
  });

  const billingQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "billing", verticalId],
    enabled: scoped && canBilling,
    queryFn: () => edgeApi.getBillingOverview({ verticalId: verticalId! }),
  });

  const salesQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "sales", verticalId],
    enabled: scoped && canSales,
    queryFn: () => edgeApi.getSalesOverview({ verticalId: verticalId! }),
  });

  const acquisitionQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "acquisition", verticalId],
    enabled: scoped && canAcquisition,
    queryFn: async () => {
      const res = await edgeApi.getAcquisitionOverview({
        verticalId: verticalId!,
      });
      return (
        unwrapData<AcquisitionOverview>(res) ??
        (res as { data?: AcquisitionOverview }).data ??
        null
      );
    },
  });

  const opsQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "operations", verticalId],
    enabled: scoped && canOps,
    queryFn: async () => {
      const res = await edgeApi.getOperationsOverview({
        verticalId: verticalId!,
      });
      return (
        unwrapData<OperationsOverview>(res) ??
        (res as { data?: OperationsOverview }).data ??
        null
      );
    },
  });

  const alertsQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "alerts", verticalId],
    enabled: scoped && canAlerts,
    queryFn: () =>
      edgeApi.listOperationalAlerts({
        limit: 6,
        verticalId: verticalId ?? undefined,
      }),
    refetchInterval: 60_000,
  });

  const provQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "provisioning", verticalId],
    enabled: scoped && canProv,
    queryFn: async () => {
      const res = await edgeApi.listProvisioningRequests({
        verticalId: verticalId!,
        limit: 1,
        offset: 0,
      });
      const page = unwrapData<{ total?: number; items?: unknown[] }>(res) ??
        (res as { data?: { total?: number } }).data;
      return { total: page?.total ?? null };
    },
  });

  const provStatsQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "prov-stats", verticalId],
    enabled: scoped && canProv,
    queryFn: () =>
      edgeApi.getProvisioningRequestStats({
        verticalId: verticalId ?? undefined,
      }),
  });

  const revenueQ = useQuery({
    queryKey: ["edge", "workspace-dashboard", "revenue", verticalId],
    enabled: scoped && canRevenue,
    queryFn: () =>
      edgeApi.getRevenueOverview({ verticalId: verticalId ?? undefined }),
  });

  const runtimeQ = useQuery({
    queryKey: ["edge", "runtime-status", verticalId],
    enabled: scoped && canRuntime,
    queryFn: () => edgeApi.getRuntimeStatus(),
    refetchInterval: 15_000,
  });

  if (!vertical || !verticalId) {
    return (
      <div className="ds-page">
        <EdgeEmptyState
          title="Aucun espace actif"
          description="Sélectionnez une verticale dans le sélecteur pour ouvrir son espace de gestion. La console n’invente jamais de contexte actif."
        />
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link href="/edge">Retour à la console globale</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (chromeMode !== "workspace") {
    return (
      <div className="ds-page">
        <EdgeEmptyState
          title="Session d’espace requise"
          description="Confirmez un espace de verticale avant de consulter ses métriques."
        />
      </div>
    );
  }

  const subOverview = parseSubscriptionOverview(subsQ.data);
  const billingOverview = parseBillingOverview(billingQ.data);
  const salesOverview = parseSalesOverview(salesQ.data);
  const provStats = parseProvisioningStats(provStatsQ.data);
  const runtime = unwrapRuntimeStatus(runtimeQ.data);
  const verticalRuntime =
    runtime?.verticals.find((v) => v.id === verticalId) ?? null;
  const alertItems = normalizeOperationalAlerts(alertsQ.data, 6);
  const revenue = unwrapData<Record<string, unknown>>(revenueQ.data);

  const tenantsAvailability = tenantsQ.isLoading
    ? "loading"
    : tenantsQ.isError || !tenantsQ.data
      ? "unavailable"
      : "available";

  const portfolioMetrics: DashboardMetric[] = [
    {
      key: "tenants",
      label: "Locataires",
      value: tenantsQ.data?.total ?? null,
      href: "/edge/tenants",
      availability: !canTenants
        ? "forbidden"
        : tenantsAvailability,
      numeric: true,
      hint: "Cette verticale uniquement",
    },
    {
      key: "tenants-active",
      label: "Locataires actifs",
      value: tenantsQ.data?.active ?? null,
      href: "/edge/tenants",
      availability: !canTenants ? "forbidden" : tenantsAvailability,
      numeric: true,
    },
    {
      key: "subs",
      label: "Abonnements",
      value: canSubs
        ? (subOverview?.total ?? subOverview?.active ?? null)
        : null,
      href: "/edge/subscriptions",
      availability: !canSubs
        ? "forbidden"
        : subsQ.isLoading
          ? "loading"
          : subsQ.isError || !subOverview
            ? "unavailable"
            : "available",
      numeric: true,
    },
    {
      key: "open-invoices",
      label: "Factures ouvertes",
      value: canBilling
        ? (billingOverview?.openInvoices ??
          billingOverview?.invoiceCount ??
          null)
        : null,
      href: "/edge/billing",
      availability: !canBilling
        ? "forbidden"
        : billingQ.isLoading
          ? "loading"
          : billingQ.isError || !billingOverview
            ? "unavailable"
            : "available",
      numeric: true,
    },
  ];

  const refreshAll = () => {
    void tenantsQ.refetch();
    void subsQ.refetch();
    void billingQ.refetch();
    void salesQ.refetch();
    void acquisitionQ.refetch();
    void opsQ.refetch();
    void alertsQ.refetch();
    void provQ.refetch();
    void provStatsQ.refetch();
    void revenueQ.refetch();
    void runtimeQ.refetch();
  };

  const anyRefreshing =
    tenantsQ.isFetching ||
    subsQ.isFetching ||
    billingQ.isFetching ||
    salesQ.isFetching ||
    opsQ.isFetching ||
    alertsQ.isFetching;

  const displayName =
    vertical.displayName ?? vertical.name ?? vertical.code ?? vertical.id;

  return (
    <div className="ds-page" data-testid="edge-workspace-dashboard">
      <EdgeContextModeBanner domainLabel="Espace de verticale" />

      <PageHeader
        title={displayName}
        description="Espace de verticale — gérez les clients, le cycle commercial, les locataires, la facturation et les opérations de cette verticale. Ce n’est pas un sélecteur de locataire."
        status={
          vertical.status ? (
            <StatusBadge status={vertical.status} label={vertical.status} />
          ) : (
            <StatusBadge tone="primary" label="Espace de travail" />
          )
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={refreshAll}
              disabled={anyRefreshing}
              data-testid="edge-workspace-dashboard-refresh"
            >
              <RefreshCw
                className={cn("size-4", anyRefreshing && "animate-spin")}
              />
              Actualiser
            </Button>
            <Button asChild variant="outline">
              <Link href={`/edge/verticals/${verticalId}`}>
                <Package className="size-4" />
                Profil de la verticale
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={isContextSwitching}
              onClick={() => {
                void exitWorkspace().catch((err: unknown) => {
                  toast.push({
                    title: "Impossible de quitter l’espace",
                    description:
                      err instanceof Error ? err.message : "Réessayer",
                    tone: "danger",
                  });
                });
              }}
            >
              Revenir au global
            </Button>
          </>
        }
      />

      {(tenantsQ.isLoading || subsQ.isLoading) && canTenants ? (
        <EdgeLoadingState label="Chargement de la vue d’ensemble de l’espace…" />
      ) : null}
      {tenantsQ.isError && canTenants ? (
        <EdgeErrorState
          description="Impossible de charger le portefeuille de locataires de cet espace."
          onRetry={() => void tenantsQ.refetch()}
        />
      ) : null}

      <Section
        title="Portefeuille"
        description={`Limité à ${displayName} (${vertical.code ?? verticalId}).`}
      >
        <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
          {portfolioMetrics.map((m) => (
            <MetricLink key={m.key} metric={m} />
          ))}
        </div>
      </Section>

      <Section title="Commercial et croissance">
        <div className="grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
          {canSales ? (
            <KpiCard
              label="Comptes commerciaux"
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
                <Link href="/edge/sales" className="text-[var(--primary)]">
                  Ouvrir les ventes
                </Link>
              }
            />
          ) : null}
          {canAcquisition ? (
            <KpiCard
              label="Candidatures ouvertes"
              value={
                acquisitionQ.isLoading ? (
                  "…"
                ) : acquisitionQ.isError || !acquisitionQ.data ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  <NumberValue
                    value={acquisitionQ.data.applicationsOpen ?? null}
                  />
                )
              }
              hint={
                <Link href="/edge/acquisition" className="text-[var(--primary)]">
                  Ouvrir l’acquisition
                </Link>
              }
            />
          ) : null}
          {canSubs ? (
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
                <Link
                  href="/edge/subscriptions"
                  className="text-[var(--primary)]"
                >
                  Ouvrir les abonnements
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
                ) : revenueQ.isError || !revenue ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  <NumberValue
                    value={
                      typeof revenue.mrr === "number"
                        ? revenue.mrr
                        : typeof revenue.recurringRevenue === "number"
                          ? revenue.recurringRevenue
                          : null
                    }
                  />
                )
              }
              hint={
                <Link href="/edge/revenue" className="text-[var(--primary)]">
                  Ouvrir les revenus
                </Link>
              }
            />
          ) : null}
          {!canSales && !canAcquisition && !canSubs && !canRevenue ? (
            <p className="type-sm text-[var(--text-muted)]">
              Aucune permission sur la vue d’ensemble commerciale pour ce rôle d’espace.
            </p>
          ) : null}
        </div>
      </Section>

      <Section title="Livraison et opérations">
        <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Provisionnement"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/edge/provisioning-requests">File</Link>
                </Button>
              }
            />
            <CardBody className="space-y-2 type-sm">
              {!canProv ? (
                <p className="text-[var(--text-muted)]">Aucune permission.</p>
              ) : provQ.isLoading ? (
                <p className="text-[var(--text-muted)]">Chargement…</p>
              ) : (
                <>
                  <p>
                    Demandes (cette verticale) :{" "}
                    <span className="tabular-nums font-semibold">
                      {provQ.isError || provQ.data?.total == null
                        ? "Indisponible"
                        : provQ.data.total}
                    </span>
                  </p>
                  {provStats ? (
                    <p className="type-caption">
                      Échecs (cette verticale) :{" "}
                      <span className="tabular-nums font-semibold">
                        {provStats.failed}
                      </span>
                    </p>
                  ) : provStatsQ.isError ? (
                    <p className="type-caption text-[var(--text-muted)]">
                      Statistiques de file indisponibles
                    </p>
                  ) : null}
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Exécution et santé"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/edge/operations">
                    <Activity className="size-4" />
                    Opérations
                  </Link>
                </Button>
              }
            />
            <CardBody className="space-y-2 type-sm">
              {canRuntime ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span>Exécution de l’espace :</span>
                  {runtimeQ.isLoading ? (
                    "…"
                  ) : runtimeQ.isError || !runtime ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : verticalRuntime ? (
                    <StatusBadge
                      status={
                        verticalRuntime.reachable
                          ? "UP"
                          : verticalRuntime.state
                      }
                    />
                  ) : (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  )}
                </div>
              ) : null}
              {canOps ? (
                opsQ.isLoading ? (
                  <p className="text-[var(--text-muted)]">Chargement…</p>
                ) : opsQ.isError || !opsQ.data ? (
                  <p className="text-[var(--text-muted)]">Indisponible</p>
                ) : (
                  <p>
                    Alertes :{" "}
                    <span className="tabular-nums font-semibold">
                      {opsQ.data.alerts.activeCount}
                    </span>{" "}
                    · Incidents :{" "}
                    <span className="tabular-nums font-semibold">
                      {opsQ.data.incidents.openCount}
                    </span>
                  </p>
                )
              ) : null}
            </CardBody>
          </Card>
        </div>
      </Section>

      {canAlerts ? (
        <Section
          title="Attention"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/edge/operations">Toutes les alertes</Link>
            </Button>
          }
        >
          {alertsQ.isLoading ? (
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
        </Section>
      ) : null}

      {domainLinks}

      <p className="type-caption flex flex-wrap gap-3">
        <span className="inline-flex items-center gap-1">
          <Building2 className="size-3.5" /> ID de l’espace :{" "}
          <span className="type-mono">{verticalId}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <ShoppingBag className="size-3.5" /> Clients ≠ locataires
        </span>
        <span className="inline-flex items-center gap-1">
          <CreditCard className="size-3.5" /> Facturation ≠ autorité sur les abonnements
        </span>
      </p>
    </div>
  );
}
