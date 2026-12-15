"use client";

/**
 * P7 — Provisioning Overview (spec §3).
 *
 * Read-only dashboard over the technical provisioning domain. Every figure is
 * computed server-side from domain *states*; the console never recomputes or
 * invents a value. Sources not deployed show "Indisponible", indicators owned
 * by another domain (grace periods → P5/P6) show "Hors P7" — never a fake 0.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi } from "@/lib/api/edge";
import { cn } from "@/lib/utils";
import type {
  OverviewActivityItem,
  OverviewIndicator,
  OverviewTone,
} from "@/types/edge-provisioning-overview";

const PERMISSION = "platform:provisioning_requests:read";

/** Labels + grouping for the backend indicator keys. */
const INDICATOR_LABELS: Record<string, { label: string; hint: string }> = {
  registeredTenants: { label: "Product Tenants enregistrés", hint: "Tous états du cycle de vie" },
  activeTenants: { label: "Locataires actifs", hint: "Cycle de vie ACTIVE" },
  pendingRequests: { label: "Demandes en attente", hint: "Demandes P7 non encore acceptées" },
  provisioningInProgress: { label: "Provisionnement en cours", hint: "Workflows non terminés" },
  provisioningSucceeded: { label: "Activations confirmées", hint: "Enregistrements d’activation ACTIVE" },
  provisioningFailed: { label: "Workflows en échec", hint: "FAILED, TIMED_OUT, COMPENSATION_FAILED" },
  requestsFailed: { label: "Demandes refusées ou en échec", hint: "REJECTED, FAILED" },
  suspendedTenants: { label: "Locataires suspendus", hint: "SUSPENDING, SUSPENDED" },
  gracePeriodTenants: { label: "Période de grâce", hint: "Donnée commerciale P5/P6" },
  decommissioningTenants: { label: "En décommission", hint: "ARCHIVING, DEPROVISIONING" },
  workflowsBlocked: { label: "Workflows bloqués", hint: "PAUSED, WAITING_APPROVAL" },
  workflowsNeedIntervention: { label: "Intervention requise", hint: "REQUIRES_INTERVENTION" },
  openHumanTasks: { label: "Tâches humaines ouvertes", hint: "OPEN, ASSIGNED, IN_PROGRESS" },
  openDeadLetters: { label: "Messages en lettre morte", hint: "Non résolus" },
  authorizationsAtRisk: { label: "Autorisations P5 révoquées / expirées", hint: "Liées à une demande non terminée" },
  backendsUnavailable: { label: "Backends produits indisponibles", hint: "DEGRADED, UNAVAILABLE, QUARANTINED" },
  capacityShortfalls: { label: "Placements sans capacité", hint: "NO_CAPACITY, NO_COMPATIBLE_TARGET, REQUIRES_REVIEW" },
  staleCapacity: { label: "Inventaires de capacité périmés", hint: "STALE" },
  openDivergences: { label: "Divergences de réconciliation", hint: "OPEN, REMEDIATING, QUARANTINED" },
  activationsPending: { label: "Activations en attente", hint: "READY_FOR_ACTIVATION, ACTIVATING" },
};

const GROUPS: { title: string; keys: string[] }[] = [
  {
    title: "Parc de locataires",
    keys: ["registeredTenants", "activeTenants", "suspendedTenants", "gracePeriodTenants", "decommissioningTenants"],
  },
  {
    title: "Demandes et exécution",
    keys: ["pendingRequests", "provisioningInProgress", "activationsPending", "provisioningSucceeded", "requestsFailed", "provisioningFailed"],
  },
  {
    title: "À traiter",
    keys: ["workflowsNeedIntervention", "workflowsBlocked", "openHumanTasks", "openDeadLetters", "authorizationsAtRisk"],
  },
  {
    title: "Ressources et cohérence",
    keys: ["backendsUnavailable", "capacityShortfalls", "staleCapacity", "openDivergences"],
  },
];

const PERIODS = [
  { value: "all", label: "Toute la période" },
  { value: "7", label: "7 derniers jours" },
  { value: "30", label: "30 derniers jours" },
  { value: "90", label: "90 derniers jours" },
];

const SLOTS = [
  { value: "", label: "Tous les environnements" },
  { value: "PROD", label: "Production" },
  { value: "STAGING", label: "Préproduction" },
  { value: "DR", label: "Reprise (DR)" },
  { value: "TEMP_TEST", label: "Test temporaire" },
];

const TONE_CLASS: Record<OverviewTone, string> = {
  neutral: "text-[var(--text-primary)]",
  positive: "text-[var(--success)]",
  warning: "text-[var(--warning)]",
  critical: "text-[var(--danger)]",
};

function statusBadgeTone(status: string): "default" | "success" | "warning" | "danger" | "info" {
  const s = status.toUpperCase();
  if (/(ACTIVE|SUCCEEDED|READY|ACCEPTED|REMEDIATED)/.test(s) && !/NOT_READY|INACTIVE/.test(s)) return "success";
  if (/(FAILED|CRITICAL|UNAVAILABLE|REJECTED|QUARANTINED|TIMED_OUT|INTERVENTION)/.test(s)) return "danger";
  if (/(SUSPEND|BLOCK|PAUSED|DEGRADED|HIGH|WAITING|PENDING|REQUESTED)/.test(s)) return "warning";
  return "info";
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

function IndicatorTile({ indicator }: { indicator: OverviewIndicator }) {
  const meta = INDICATOR_LABELS[indicator.key] ?? { label: indicator.key, hint: "" };
  const value =
    indicator.status === "OK" ? (
      <span className={cn("type-2xl font-semibold tabular-nums", TONE_CLASS[indicator.tone])}>
        {indicator.value?.toLocaleString("fr-FR")}
      </span>
    ) : (
      <Badge tone="default">{indicator.status === "NOT_TRACKED" ? "Hors P7" : "Indisponible"}</Badge>
    );
  const body = (
    <div
      className="flex h-full flex-col gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-3)] transition-colors hover:border-[var(--primary)]"
      data-testid={`overview-indicator-${indicator.key}`}
      title={indicator.states.length ? `États comptés : ${indicator.states.join(", ")}` : meta.hint}
    >
      <span className="type-xs text-[var(--text-secondary)]">{meta.label}</span>
      <div className="min-h-8">{value}</div>
      <span className="type-xs text-[var(--text-muted)]">{meta.hint}</span>
    </div>
  );
  return indicator.href && indicator.status === "OK" ? (
    <Link href={indicator.href} className="block focus-visible:outline-2 focus-visible:outline-[var(--primary)]">
      {body}
    </Link>
  ) : (
    body
  );
}

function ActivityList({
  title,
  items,
  empty,
}: {
  title: string;
  items: OverviewActivityItem[];
  empty: string;
}) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardBody>
        {items.length === 0 ? (
          <p className="type-sm text-[var(--text-muted)]">{empty}</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {items.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 py-2">
                <Link href={item.href} className="min-w-0 flex-1 hover:underline">
                  <span className="block truncate type-sm text-[var(--text-primary)]">{item.label}</span>
                  <span className="type-xs text-[var(--text-muted)]">{formatDate(item.at)}</span>
                </Link>
                <Badge tone={statusBadgeTone(item.status)}>{item.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

function OverviewContent() {
  const [period, setPeriod] = useState("all");
  const [slot, setSlot] = useState("");
  const [productId, setProductId] = useState("");

  const from = useMemo(() => {
    if (period === "all") return undefined;
    const d = new Date();
    d.setDate(d.getDate() - Number(period));
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }, [period]);

  const products = useQuery({
    queryKey: ["edge", "registry", "products", "overview-filter"],
    queryFn: async () => (await edgeApi.listRegistryProducts({ limit: 100 })).data,
    staleTime: 5 * 60_000,
  });

  const overview = useQuery({
    queryKey: ["edge", "provisioning", "overview", { from, slot, productId }],
    queryFn: async () =>
      (
        await edgeApi.getProvisioningOverview({
          from,
          environmentSlot: slot || undefined,
          productId: productId || undefined,
        })
      ).data,
    refetchInterval: 60_000,
  });

  const indicators = useMemo(
    () => new Map((overview.data?.indicators ?? []).map((i) => [i.key, i])),
    [overview.data],
  );
  const unavailable = Object.entries(overview.data?.sources ?? {}).filter(([, v]) => v === "UNAVAILABLE");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3" role="group" aria-label="Filtres">
        <label className="flex flex-col gap-1 type-xs text-[var(--text-secondary)]">
          Produit
          <Select value={productId} onChange={(e) => setProductId(e.target.value)} aria-label="Produit">
            <option value="">Tous les produits</option>
            {(products.data?.items ?? []).map((p) => (
              <option key={p.id} value={p.productId}>
                {p.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 type-xs text-[var(--text-secondary)]">
          Environnement
          <Select value={slot} onChange={(e) => setSlot(e.target.value)} aria-label="Environnement">
            {SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 type-xs text-[var(--text-secondary)]">
          Période
          <Select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Période">
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </label>
        <Button
          variant="outline"
          onClick={() => overview.refetch()}
          disabled={overview.isFetching}
          aria-label="Actualiser"
        >
          <RefreshCw className={cn("size-4", overview.isFetching && "animate-spin")} aria-hidden />
          Actualiser
        </Button>
        {overview.data ? (
          <span className="type-xs text-[var(--text-muted)]">
            Mis à jour {formatDate(overview.data.generatedAt)}
          </span>
        ) : null}
      </div>

      {overview.isLoading ? (
        <EdgeLoadingState label="Chargement de la vue d'ensemble…" />
      ) : overview.isError ? (
        <EdgeErrorState
          title="Vue d’ensemble indisponible"
          error={overview.error}
          onRetry={() => overview.refetch()}
        />
      ) : !overview.data ? (
        <EdgeEmptyState title="Aucune donnée" />
      ) : (
        <>
          {unavailable.length > 0 ? (
            <p className="rounded-[var(--radius-sm)] border border-[var(--warning)] bg-[var(--warning-soft)] p-[var(--space-3)] type-sm text-[var(--text-primary)]">
              Certaines sources ne sont pas déployées sur ce control plane ({unavailable.map(([k]) => k).join(", ")}) :
              les indicateurs concernés sont marqués « Indisponible ».
            </p>
          ) : null}

          {GROUPS.map((group) => (
            <section key={group.title} aria-labelledby={`grp-${group.title}`}>
              <h2 id={`grp-${group.title}`} className="mb-2 type-sm font-medium text-[var(--text-secondary)]">
                {group.title}
              </h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                {group.keys
                  .map((k) => indicators.get(k))
                  .filter((i): i is OverviewIndicator => Boolean(i))
                  .map((i) => (
                    <IndicatorTile key={i.key} indicator={i} />
                  ))}
              </div>
            </section>
          ))}

          {overview.data.divergencesBySeverity ? (
            <div className="flex flex-wrap items-center gap-2 type-sm text-[var(--text-secondary)]">
              Divergences ouvertes par gravité :
              <Badge tone="danger">Critique {overview.data.divergencesBySeverity.CRITICAL}</Badge>
              <Badge tone="warning">Haute {overview.data.divergencesBySeverity.HIGH}</Badge>
              <Badge tone="info">Moyenne {overview.data.divergencesBySeverity.MEDIUM}</Badge>
              <Badge tone="default">Basse {overview.data.divergencesBySeverity.LOW}</Badge>
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <ActivityList
              title="Interventions humaines requises"
              items={overview.data.queues.interventions}
              empty="Aucun workflow en attente d'intervention."
            />
            <ActivityList
              title="Opérations en échec"
              items={overview.data.queues.failures}
              empty="Aucun workflow en échec."
            />
            <ActivityList
              title="Dernières demandes"
              items={overview.data.queues.recentRequests}
              empty="Aucune demande de provisioning."
            />
            <ActivityList
              title="Dernières activations"
              items={overview.data.queues.recentActivations}
              empty="Aucune activation."
            />
            <ActivityList
              title="Suspensions et transitions récentes"
              items={overview.data.queues.recentLifecycle}
              empty="Aucune transition hors état actif."
            />
            <ActivityList
              title="Divergences de réconciliation"
              items={overview.data.queues.divergences}
              empty="Aucune divergence ouverte."
            />
            <ActivityList
              title="Alertes backends produits"
              items={overview.data.queues.backendAlerts}
              empty="Tous les backends produits enregistrés sont opérationnels."
            />
          </div>
        </>
      )}
    </div>
  );
}

export function EdgeProvisioningOverviewModule() {
  return (
    <EdgePermissionGate
      permission={PERMISSION}
      fallback={
        <EdgeForbiddenState description="La permission platform:provisioning_requests:read est requise pour consulter la vue d'ensemble du provisioning." />
      }
    >
      <OverviewContent />
    </EdgePermissionGate>
  );
}
