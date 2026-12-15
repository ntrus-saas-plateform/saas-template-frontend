"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { LiveCompleteAdapterStatusBadge } from "@/components/edge/live-complete/adapter-status-badge";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type Tab =
  | "overview"
  | "registry"
  | "changes"
  | "renewals"
  | "trials"
  | "entitlements"
  | "suspension"
  | "enterprise"
  | "billing"
  | "provisioning"
  | "policies"
  | "analytics";

function asRecordList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (!data || typeof data !== "object") return [];
  const obj = data as { data?: unknown; items?: unknown };
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj.items)) return obj.items as Record<string, unknown>[];
  return [];
}

const TABS: { id: Tab; label: string; permission: string }[] = [
  {
    id: "overview",
    label: "Vue d’ensemble",
    permission: "platform:subscriptions:read_analytics",
  },
  {
    id: "registry",
    label: "Registre",
    permission: "platform:subscriptions:read",
  },
  {
    id: "changes",
    label: "Changements",
    permission: "platform:subscriptions:change_plan",
  },
  {
    id: "renewals",
    label: "Renouvellements",
    permission: "platform:subscriptions:renew",
  },
  {
    id: "trials",
    label: "Essais",
    permission: "platform:subscriptions:manage_trials",
  },
  {
    id: "entitlements",
    label: "Droits",
    permission: "platform:subscriptions:read_entitlements",
  },
  {
    id: "suspension",
    label: "Pause / annulation",
    permission: "platform:subscriptions:read",
  },
  {
    id: "enterprise",
    label: "Entreprise",
    permission: "platform:subscriptions:read_enterprise",
  },
  {
    id: "billing",
    label: "Facturation",
    permission: "platform:subscriptions:manage_integrations",
  },
  {
    id: "provisioning",
    label: "Provisionnement",
    permission: "platform:subscriptions:manage_integrations",
  },
  {
    id: "policies",
    label: "Politiques",
    permission: "platform:subscriptions:manage_policies",
  },
  {
    id: "analytics",
    label: "Analytique",
    permission: "platform:subscriptions:read_analytics",
  },
];

const SUBSCRIPTIONS_SECTION_IDS = TABS.map((t) => t.id) as Tab[];

const EMPTY_DRAFT_FORM = {
  accountId: "",
  productId: "",
  currency: "USD",
  planId: "",
  planCode: "",
  packageId: "",
  contractId: "",
  billingFrequency: "MONTHLY",
};

const BILLING_FREQUENCY_OPTIONS = [
  "MONTHLY",
  "QUARTERLY",
  "SEMI_ANNUAL",
  "ANNUAL",
] as const;

const SUBSCRIPTIONS_STUDIO_GROUPS: {
  title: string;
  itemIds: Tab[];
}[] = [
  { title: "Registre", itemIds: ["overview", "registry", "analytics"] },
  {
    title: "Cycle de vie",
    itemIds: [
      "changes",
      "renewals",
      "trials",
      "suspension",
      "enterprise",
      "policies",
    ],
  },
  {
    title: "Droits et provisionnement",
    itemIds: ["entitlements", "provisioning"],
  },
  { title: "Lien de facturation", itemIds: ["billing"] },
];

export default function EdgeSubscriptionsPage() {
  return (
    <Suspense
      fallback={<EdgeLoadingState label="Chargement de l’espace abonnements…" />}
    >
      <EdgeSubscriptionsStudio />
    </Suspense>
  );
}

function EdgeSubscriptionsStudio() {
  const { permissions, isLoading: platformLoading, activeVerticalId } =
    useEdgePlatform();
  const queryClient = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<Tab>(
    "overview",
    SUBSCRIPTIONS_SECTION_IDS,
  );
  const [draftForm, setDraftForm] = useState(EMPTY_DRAFT_FORM);
  const [handoffId, setHandoffId] = useState("");
  const [acceptHandoff, setAcceptHandoff] = useState(true);
  const [suspendForm, setSuspendForm] = useState({
    subscriptionId: "",
    reason: "",
  });
  const [resumeForm, setResumeForm] = useState({
    subscriptionId: "",
    confirm: false,
  });
  const [cancelForm, setCancelForm] = useState({
    subscriptionId: "",
    reason: "",
    confirm: false,
  });
  const [changeSubId, setChangeSubId] = useState("");
  const [renewalSubId, setRenewalSubId] = useState("");
  const [entitlementSubId, setEntitlementSubId] = useState("");
  const [registryStatus, setRegistryStatus] = useState("");
  const [changeForm, setChangeForm] = useState({
    changeType: "PLAN_CHANGE",
    billingFrequency: "",
    reason: "",
  });
  const [trialForm, setTrialForm] = useState({
    accountId: "",
    productId: "",
    durationDays: "14",
  });
  const [billingHub, setBillingHub] = useState({
    subscriptionId: "",
    coordinationId: "",
    billingAccountRef: "",
  });
  const [provisioningHub, setProvisioningHub] = useState({
    subscriptionId: "",
    reqId: "",
    tenantRef: "",
  });
  const [createDraftOpen, setCreateDraftOpen] = useState(false);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [trialOpen, setTrialOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [requestBillingOpen, setRequestBillingOpen] = useState(false);
  const [confirmBillingOpen, setConfirmBillingOpen] = useState(false);
  const [requestProvOpen, setRequestProvOpen] = useState(false);
  const [completeProvOpen, setCompleteProvOpen] = useState(false);

  const canReadAny = useMemo(
    () =>
      TABS.some((t) => hasEdgePermission(permissions, t.permission)) ||
      hasEdgePermission(permissions, "platform:subscriptions:read"),
    [permissions],
  );

  const overviewQuery = useQuery({
    queryKey: ["edge", "subscriptions", "overview", activeVerticalId],
    queryFn: () =>
      edgeApi.getSubscriptionOverview({ verticalId: activeVerticalId ?? undefined }),
    enabled:
      (tab === "overview" || tab === "policies") && canReadAny,
  });

  const policiesQuery = useQuery({
    queryKey: ["edge", "subscriptions", "policies", activeVerticalId],
    queryFn: () => edgeApi.getSubscriptionPolicies(),
    enabled: tab === "policies" && canReadAny,
    retry: false,
  });

  const analyticsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "analytics", activeVerticalId],
    queryFn: () =>
      edgeApi.getSubscriptionAnalytics({ verticalId: activeVerticalId ?? undefined }),
    enabled: tab === "analytics" && canReadAny,
  });

  const listQuery = useQuery({
    queryKey: ["edge", "subscriptions", "list", registryStatus, activeVerticalId],
    queryFn: () =>
      edgeApi.listSubscriptions({
        limit: 50,
        status: registryStatus || undefined,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled:
      (tab === "registry" ||
        tab === "changes" ||
        tab === "renewals" ||
        tab === "entitlements" ||
        tab === "suspension" ||
        tab === "billing" ||
        tab === "provisioning" ||
        tab === "enterprise") &&
      canReadAny,
  });

  const trialsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "trials", activeVerticalId],
    queryFn: () =>
      edgeApi.listSubscriptionTrials({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "trials" && canReadAny,
  });

  const changesQuery = useQuery({
    queryKey: ["edge", "subscriptions", "changes", changeSubId],
    queryFn: () => edgeApi.listSubscriptionChanges(changeSubId),
    enabled:
      tab === "changes" && Boolean(changeSubId) && canReadAny,
  });

  const renewalsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "renewals", renewalSubId],
    queryFn: () => edgeApi.listSubscriptionRenewals(renewalSubId),
    enabled:
      tab === "renewals" && Boolean(renewalSubId) && canReadAny,
  });

  const entitlementsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "entitlements", entitlementSubId],
    queryFn: () => edgeApi.listSubscriptionEntitlements(entitlementSubId),
    enabled:
      tab === "entitlements" &&
      Boolean(entitlementSubId) &&
      canReadAny,
  });

  const handoffsQuery = useQuery({
    queryKey: [
      "edge",
      "sales",
      "handoffs",
      "for-subscription",
      activeVerticalId,
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listSalesHandoffs({});
      return data;
    },
    enabled: tab === "registry" && canReadAny,
    retry: false,
  });

  const productsQuery = useQuery({
    queryKey: [
      "edge",
      "products",
      "for-subscription-draft",
      activeVerticalId,
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      });
      return data ?? [];
    },
    enabled: (tab === "registry" || tab === "trials") && canReadAny,
    retry: false,
  });

  const accountsQuery = useQuery({
    queryKey: [
      "edge",
      "sales",
      "accounts",
      "for-subscription-draft",
      activeVerticalId,
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listSalesAccounts({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      });
      return data;
    },
    enabled: (tab === "registry" || tab === "trials") && canReadAny,
    retry: false,
  });

  const plansQuery = useQuery({
    queryKey: [
      "edge",
      "commercial",
      "plans",
      "for-subscription-draft",
      draftForm.productId,
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialPlans(
        draftForm.productId || undefined,
      );
      return data ?? [];
    },
    enabled:
      (createDraftOpen || tab === "registry") && canReadAny,
    retry: false,
  });

  const packagesQuery = useQuery({
    queryKey: [
      "edge",
      "commercial",
      "packages",
      "for-subscription-draft",
      draftForm.productId,
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listSolutionPackages(
        draftForm.productId || undefined,
      );
      return data ?? [];
    },
    enabled:
      (createDraftOpen || tab === "registry") && canReadAny,
    retry: false,
  });

  const contractsQuery = useQuery({
    queryKey: [
      "edge",
      "sales",
      "contracts",
      "for-subscription-draft",
      activeVerticalId,
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listSalesContracts({
        verticalId: activeVerticalId ?? undefined,
      });
      return data;
    },
    enabled:
      (createDraftOpen || tab === "registry") && canReadAny,
    retry: false,
  });

  const createDraft = useMutation({
    mutationFn: () =>
      edgeApi.createSubscription({
        accountId: draftForm.accountId,
        productId: draftForm.productId,
        currency: draftForm.currency.trim() || undefined,
        planId: draftForm.planId.trim() || undefined,
        planCode: draftForm.planCode.trim() || undefined,
        packageId: draftForm.packageId.trim() || undefined,
        contractId: draftForm.contractId.trim() || undefined,
        billingFrequency: draftForm.billingFrequency.trim() || undefined,
      }),
    onSuccess: () => {
      setCreateDraftOpen(false);
      setDraftForm(EMPTY_DRAFT_FORM);
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions"],
      });
    },
  });

  const fromHandoff = useMutation({
    mutationFn: () =>
      edgeApi.createSubscriptionFromHandoff({
        handoffId,
        acceptHandoff,
      }),
    onSuccess: () => {
      setHandoffOpen(false);
      setHandoffId("");
      setAcceptHandoff(true);
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions"],
      });
    },
  });

  const suspendSub = useMutation({
    mutationFn: () =>
      edgeApi.suspendSubscription(suspendForm.subscriptionId, {
        reason: suspendForm.reason,
      }),
    onSuccess: () => {
      setSuspendOpen(false);
      setSuspendForm({ subscriptionId: "", reason: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions"],
      });
    },
  });

  const resumeSub = useMutation({
    mutationFn: () =>
      edgeApi.reactivateSubscription(resumeForm.subscriptionId),
    onSuccess: () => {
      setResumeOpen(false);
      setResumeForm({ subscriptionId: "", confirm: false });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions"],
      });
    },
  });

  const cancelSub = useMutation({
    mutationFn: () =>
      edgeApi.cancelSubscription(cancelForm.subscriptionId, {
        reason: cancelForm.reason,
      }),
    onSuccess: () => {
      setCancelOpen(false);
      setCancelForm({ subscriptionId: "", reason: "", confirm: false });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions"],
      });
    },
  });

  const createChange = useMutation({
    mutationFn: () => {
      const proposedConfig: Record<string, unknown> = {};
      if (changeForm.billingFrequency.trim()) {
        proposedConfig.billingFrequency = changeForm.billingFrequency.trim();
      }
      return edgeApi.createSubscriptionChange(changeSubId, {
        changeType: changeForm.changeType,
        proposedConfig: Object.keys(proposedConfig).length
          ? proposedConfig
          : undefined,
        reason: changeForm.reason || undefined,
      });
    },
    onSuccess: () => {
      setChangeOpen(false);
      setChangeForm((s) => ({ ...s, reason: "", billingFrequency: "" }));
      void changesQuery.refetch();
    },
  });

  const createRenewal = useMutation({
    mutationFn: () => edgeApi.createSubscriptionRenewal(renewalSubId),
    onSuccess: () => void renewalsQuery.refetch(),
  });

  const startTrial = useMutation({
    mutationFn: () =>
      edgeApi.startSubscriptionTrial({
        accountId: trialForm.accountId,
        productId: trialForm.productId,
        durationDays: Number(trialForm.durationDays) || undefined,
      }),
    onSuccess: () => {
      setTrialOpen(false);
      setTrialForm({ accountId: "", productId: "", durationDays: "14" });
      void trialsQuery.refetch();
    },
  });

  const hubRequestBilling = useMutation({
    mutationFn: () =>
      edgeApi.requestSubscriptionBillingCoordination(billingHub.subscriptionId, {
        billingAccountRef: billingHub.billingAccountRef || undefined,
      }),
    onSuccess: () => {
      setRequestBillingOpen(false);
      setBillingHub((s) => ({ ...s, billingAccountRef: "" }));
    },
  });

  const hubConfirmBilling = useMutation({
    mutationFn: () =>
      edgeApi.confirmSubscriptionBillingCoordination(
        billingHub.subscriptionId,
        billingHub.coordinationId,
      ),
    onSuccess: () => {
      setConfirmBillingOpen(false);
      setBillingHub((s) => ({ ...s, coordinationId: "" }));
    },
  });

  const hubRequestProvisioning = useMutation({
    mutationFn: () =>
      edgeApi.requestSubscriptionProvisioning(provisioningHub.subscriptionId),
    onSuccess: () => setRequestProvOpen(false),
  });

  const hubCompleteProvisioning = useMutation({
    mutationFn: () =>
      edgeApi.completeSubscriptionProvisioning(
        provisioningHub.subscriptionId,
        provisioningHub.reqId,
        { tenantRef: provisioningHub.tenantRef || undefined },
      ),
    onSuccess: () => {
      setCompleteProvOpen(false);
      setProvisioningHub((s) => ({ ...s, reqId: "", tenantRef: "" }));
    },
  });

  const subs = useMemo(() => {
    const data = listQuery.data;
    if (Array.isArray(data)) return data as Record<string, unknown>[];
    return (
      (data as { items?: Record<string, unknown>[] } | undefined)?.items ?? []
    );
  }, [listQuery.data]);

  const handoffPickOptions = useMemo(() => {
    const raw = handoffsQuery.data as
      | { items?: Record<string, unknown>[] }
      | Record<string, unknown>[]
      | undefined;
    const items = Array.isArray(raw) ? raw : (raw?.items ?? []);
    return items
      .map((h) => {
        const id = String(h.id ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: `${String(h.handoffNumber ?? id).slice(0, 16)} · ${String(h.status ?? "handoff")}`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [handoffsQuery.data]);

  const productPickOptions = useMemo(
    () =>
      (productsQuery.data ?? []).map((p) => ({
        id: p.id,
        label: `${p.code} — ${p.name}`,
      })),
    [productsQuery.data],
  );

  const accountPickOptions = useMemo(() => {
    const raw = accountsQuery.data as
      | { items?: Record<string, unknown>[] }
      | Record<string, unknown>[]
      | undefined;
    const items = Array.isArray(raw) ? raw : (raw?.items ?? []);
    return items
      .map((a) => {
        const id = String(a.id ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: `${String(a.legalName ?? a.tradeName ?? id).slice(0, 40)} · ${id.slice(0, 8)}…`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [accountsQuery.data]);

  const planPickOptions = useMemo(
    () =>
      (plansQuery.data ?? []).map((p) => ({
        id: p.id,
        label: `${p.code} — ${p.name}`,
        code: p.code,
      })),
    [plansQuery.data],
  );

  const packagePickOptions = useMemo(
    () =>
      (packagesQuery.data ?? []).map((p) => ({
        id: p.id,
        label: `${p.code} — ${p.name}`,
      })),
    [packagesQuery.data],
  );

  const contractPickOptions = useMemo(() => {
    const items = asRecordList(contractsQuery.data);
    return items
      .map((c) => {
        const id = String(c.id ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: `${String(c.contractNumber ?? c.status ?? id).slice(0, 24)} · ${id.slice(0, 8)}…`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [contractsQuery.data]);

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return SUBSCRIPTIONS_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .map((id) => TABS.find((t) => t.id === id))
        .filter((t): t is (typeof TABS)[number] => Boolean(t))
        .filter((t) => hasEdgePermission(permissions, t.permission))
        .map((t) => ({ id: t.id, label: t.label })),
    })).filter((g) => g.items.length > 0);
  }, [permissions]);

  if (platformLoading) {
    return <EdgeLoadingState label="Chargement des abonnements…" />;
  }
  if (!canReadAny) return <EdgeForbiddenState />;

  const overviewEnvelope = overviewQuery.data as
    | (Record<string, unknown> & { data?: Record<string, unknown> })
    | undefined;
  const overview =
    overviewEnvelope?.data && typeof overviewEnvelope.data === "object"
      ? overviewEnvelope.data
      : overviewEnvelope;
  const analytics = analyticsQuery.data as
    | {
        label?: string;
        disclaimer?: string;
        recognizedRevenue?: unknown;
      }
    | undefined;

  return (
    <EdgeStudioShell
      title="Espace abonnements"
      domainLabel="Abonnements"
      description="Contrats, activation, droits et renouvellements. Un abonnement devient actif une fois validé, provisionné et, si nécessaire, facturé."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as Tab)}
      actions={
        <>
          <LiveCompleteAdapterStatusBadge />
          <Link
            href="/edge/billing"
            className="type-sm text-[var(--primary)] underline-offset-2 hover:underline"
          >
            Facturation →
          </Link>
        </>
      }
    >
      {tab === "overview" ? (
        <EdgePermissionGate permission="platform:subscriptions:read_analytics">
          {overviewQuery.isLoading ? (
            <EdgeLoadingState label="Chargement de la vue d’ensemble…" />
          ) : overviewQuery.isError ? (
            <EdgeErrorState
              error={overviewQuery.error}
              onRetry={() => void overviewQuery.refetch()}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  label="Total"
                  value={pickMetric(overview, ["total", "subscriptionsTotal"])}
                />
                <MetricCard
                  label="Actif"
                  value={pickMetric(overview, ["active", "activeCount"])}
                />
                <MetricCard
                  label="Brouillon"
                  value={pickMetric(overview, ["draft", "draftCount"])}
                />
                <MetricCard
                  label="Suspendu"
                  value={pickMetric(overview, ["suspended", "suspendedCount"])}
                />
              </div>
              {overview?.note ? (
                <p className="text-sm text-muted-foreground">
                  {String(overview.note)}
                </p>
              ) : null}
            </div>
          )}
        </EdgePermissionGate>
      ) : null}

      {tab === "registry" ? (
        <EdgePermissionGate permission="platform:subscriptions:read">
          <section className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-xs text-muted-foreground" htmlFor="sub-registry-status">
                Filtrer par statut
              </label>
              <Select
                id="sub-registry-status"
                className={fieldControlClass + " max-w-xs"}
                value={registryStatus}
                onChange={(e) => setRegistryStatus(e.target.value)}
                aria-label="Filtrer les abonnements par statut"
              >
                <option value="">Tous les statuts</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="TRIAL">TRIAL</option>
              </Select>
            </div>

            <EdgePermissionGate permission="platform:subscriptions:create">
              <div className="space-y-3 rounded-xl border border-border/70 p-4">
                <h2 className="text-sm font-medium">
                  Créer un abonnement brouillon
                </h2>
                <Button
                  size="sm"
                  onClick={() => {
                    createDraft.reset();
                    setDraftForm(EMPTY_DRAFT_FORM);
                    setCreateDraftOpen(true);
                  }}
                  data-testid="create-draft-open"
                >
                  Créer un abonnement brouillon
                </Button>
              </div>

              <div className="rounded-xl border border-border/70 p-4">
                <Button
                  size="sm"
                  onClick={() => {
                    fromHandoff.reset();
                    setAcceptHandoff(true);
                    setHandoffOpen(true);
                  }}
                  data-testid="create-handoff-open"
                >
                  Créer depuis une passation
                </Button>
              </div>
            </EdgePermissionGate>

            {listQuery.isLoading ? (
              <EdgeLoadingState label="Chargement du registre…" />
            ) : listQuery.isError ? (
              <EdgeErrorState
                error={listQuery.error}
                onRetry={() => void listQuery.refetch()}
              />
            ) : !subs.length ? (
              <EdgeEmptyState title="Aucun abonnement pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {subs.map((s) => (
                  <li key={String(s.id)} className="flex flex-wrap gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/edge/subscriptions/${String(s.id)}`}
                        className="font-medium hover:underline"
                      >
                        {String(s.subscriptionNumber ?? s.id)}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        Compte {String(s.accountId).slice(0, 8)}… · Verticale{" "}
                        {String(s.productId).slice(0, 8)}…
                      </p>
                    </div>
                    <Badge tone="default">{String(s.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "changes" ? (
        <EdgePermissionGate permission="platform:subscriptions:change_plan">
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Changements de plan et de composition encadrés, par espace d’abonnement.
            </p>
            <SubscriptionPicker
              subs={subs}
              value={changeSubId}
              onChange={setChangeSubId}
            />
            {changeSubId ? (
              <div className="space-y-3 rounded-xl border border-border/70 p-4">
                <h2 className="text-sm font-medium">
                  Créer une demande de changement
                </h2>
                <Button
                  size="sm"
                  onClick={() => {
                    createChange.reset();
                    setChangeOpen(true);
                  }}
                  data-testid="create-change-open"
                >
                  Créer une demande de changement
                </Button>
              </div>
            ) : null}
            {changeSubId && changesQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des demandes de changement…" />
            ) : changeSubId && !asRecordList(changesQuery.data).length ? (
              <EdgeEmptyState title="Aucune demande de changement" />
            ) : changeSubId ? (
              <EntityList
                items={asRecordList(changesQuery.data)}
                labelKey="changeType"
              />
            ) : (
              <EdgeEmptyState title="Sélectionnez un abonnement" />
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "renewals" ? (
        <EdgePermissionGate permission="platform:subscriptions:renew">
          <section className="space-y-4">
            <SubscriptionPicker
              subs={subs}
              value={renewalSubId}
              onChange={setRenewalSubId}
            />
            {renewalSubId ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 p-4">
                <Button
                  type="button"
                  disabled={createRenewal.isPending}
                  onClick={() => createRenewal.mutate()}
                >
                  Créer un renouvellement
                </Button>
                {createRenewal.isError ? (
                  <p className="text-sm text-destructive">
                    {(createRenewal.error as EdgeApiError)?.message ??
                      "Le renouvellement a échoué"}
                  </p>
                ) : null}
              </div>
            ) : null}
            {renewalSubId && renewalsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des renouvellements…" />
            ) : renewalSubId &&
              !asRecordList(renewalsQuery.data).length ? (
              <EdgeEmptyState title="Aucun événement de renouvellement" />
            ) : renewalSubId ? (
              <EntityList
                items={asRecordList(renewalsQuery.data)}
                labelKey="status"
              />
            ) : (
              <EdgeEmptyState title="Sélectionnez un abonnement" />
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "trials" ? (
        <EdgePermissionGate permission="platform:subscriptions:manage_trials">
          <section className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">Démarrer un essai</h2>
              <Button
                size="sm"
                onClick={() => {
                  startTrial.reset();
                  setTrialOpen(true);
                }}
                data-testid="start-trial-open"
              >
                Démarrer un essai
              </Button>
            </div>
            {trialsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des essais…" />
            ) : trialsQuery.isError ? (
              <EdgeErrorState
                error={trialsQuery.error}
                onRetry={() => void trialsQuery.refetch()}
              />
            ) : !asRecordList(trialsQuery.data).length ? (
              <EdgeEmptyState title="Aucun essai" />
            ) : (
              <EntityList
                items={asRecordList(trialsQuery.data)}
                labelKey="status"
              />
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "entitlements" ? (
        <EdgePermissionGate permission="platform:subscriptions:read_entitlements">
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Les instantanés sont calculés et publiés depuis l’espace ; l’application à l’exécution se fait en aval. L’analyse de dérive compare les instantanés Edge à l’état prêt du BB (point d’entrée opérateur/cron).
            </p>
            <EdgePermissionGate permission="platform:subscriptions:reconcile_entitlements">
              <DriftScanActions />
            </EdgePermissionGate>
            <SubscriptionPicker
              subs={subs}
              value={entitlementSubId}
              onChange={setEntitlementSubId}
            />
            {entitlementSubId && entitlementsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des droits…" />
            ) : entitlementSubId &&
              !asRecordList(entitlementsQuery.data).length ? (
              <EdgeEmptyState title="Aucun instantané de droits" />
            ) : entitlementSubId ? (
              <EntityList
                items={asRecordList(entitlementsQuery.data)}
                labelKey="version"
              />
            ) : (
              <EdgeEmptyState title="Sélectionnez un abonnement" />
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "suspension" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:subscriptions:suspend">
            <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
              <h2 className="text-sm font-medium">Mettre en pause</h2>
              <Button
                size="sm"
                onClick={() => {
                  suspendSub.reset();
                  setSuspendOpen(true);
                }}
                data-testid="suspend-open"
              >
                Mettre en pause
              </Button>
            </div>
          </EdgePermissionGate>

          <EdgePermissionGate permission="platform:subscriptions:reactivate">
            <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
              <h2 className="text-sm font-medium">Reprendre</h2>
              <Button
                size="sm"
                onClick={() => {
                  resumeSub.reset();
                  setResumeOpen(true);
                }}
                data-testid="resume-open"
              >
                Reprendre
              </Button>
            </div>
          </EdgePermissionGate>

          <EdgePermissionGate permission="platform:subscriptions:cancel">
            <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
              <h2 className="text-sm font-medium">Annuler</h2>
              <Button
                size="sm"
                onClick={() => {
                  cancelSub.reset();
                  setCancelOpen(true);
                }}
                data-testid="cancel-open"
              >
                Annuler
              </Button>
            </div>
          </EdgePermissionGate>
        </section>
      ) : null}

      {tab === "enterprise" ? (
        <EdgePermissionGate permission="platform:subscriptions:read_enterprise">
          <p className="text-sm text-muted-foreground">
            Les surcouches entreprise s’attachent à la création de l’abonnement (
            <code className="text-xs">enterpriseProfile</code>). Utilisez l’espace de l’abonnement pour les conditions entreprise propres à chaque abonnement.
          </p>
          {!subs.filter((s) => s.enterpriseProfile).length ? (
            <EdgeEmptyState title="Aucune surcouche entreprise dans la liste actuelle" />
          ) : (
            <EntityList
              items={subs.filter((s) => s.enterpriseProfile)}
              labelKey="subscriptionNumber"
            />
          )}
        </EdgePermissionGate>
      ) : null}

      {tab === "billing" ? (
        <EdgePermissionGate permission="platform:subscriptions:manage_integrations">
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">
              La coordination de facturation confirme un compte de facturation externe (P6). Cette console ne collecte pas de moyen de paiement — utilisez les actions de l’espace une fois l’abonnement approuvé.
            </p>
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">
                Demander la coordination de facturation
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  hubRequestBilling.reset();
                  setRequestBillingOpen(true);
                }}
                data-testid="request-billing-open"
              >
                Demander la coordination de facturation
              </Button>
            </div>
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">
                Confirmer la coordination de facturation
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  hubConfirmBilling.reset();
                  hubRequestBilling.reset();
                  setConfirmBillingOpen(true);
                }}
                data-testid="confirm-billing-open"
              >
                Confirmer la coordination de facturation
              </Button>
            </div>
            <SubscriptionLinkList subs={subs} />
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "provisioning" ? (
        <EdgePermissionGate permission="platform:subscriptions:manage_integrations">
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Le provisionnement doit être terminé avant l’activation lorsque{" "}
              <code className="text-xs">provisioningRequired</code> est défini. La création du locataire reste dans l’adaptateur de provisionnement, pas ici.
            </p>
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">
                Demander le provisionnement
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  hubRequestProvisioning.reset();
                  setRequestProvOpen(true);
                }}
                data-testid="request-provisioning-open"
              >
                Demander le provisionnement
              </Button>
            </div>
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">
                Terminer le provisionnement
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  hubCompleteProvisioning.reset();
                  hubRequestProvisioning.reset();
                  setCompleteProvOpen(true);
                }}
                data-testid="complete-provisioning-open"
              >
                Terminer le provisionnement
              </Button>
            </div>
            <SubscriptionLinkList subs={subs} />
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "policies" ? (
        <EdgePermissionGate permission="platform:subscriptions:manage_policies">
          <section className="space-y-4">
            {policiesQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des politiques…" />
            ) : policiesQuery.isSuccess ? (
              (() => {
                const policies = Array.isArray(policiesQuery.data)
                  ? (policiesQuery.data as Record<string, unknown>[])
                  : (
                      (policiesQuery.data as { items?: Record<string, unknown>[] })
                        ?.items ?? []
                    );
                return policies.length ? (
                  <EntityList items={policies} labelKey="code" />
                ) : (
                  <EdgeEmptyState title="Aucune politique configurée" />
                );
              })()
            ) : (
              <p className="text-sm text-muted-foreground">
                {String(
                  (overviewQuery.data as { note?: string } | undefined)?.note ??
                    "Les politiques d’activation sont configurées côté serveur et appliquées à l’activation. Les conditions de chaque espace d’abonnement reflètent l’évaluation en direct de la politique.",
                )}
              </p>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "analytics" ? (
        <EdgePermissionGate permission="platform:subscriptions:read_analytics">
          {analyticsQuery.isLoading ? (
            <EdgeLoadingState label="Chargement de l’analytique…" />
          ) : analyticsQuery.isError ? (
            <EdgeErrorState
              error={analyticsQuery.error}
              onRetry={() => void analyticsQuery.refetch()}
            />
          ) : (
            <HonestAnalytics analytics={analytics} overview={overview} />
          )}
        </EdgePermissionGate>
      ) : null}

      {/* Modal forms live outside the section conditionals so submission
          states survive section changes (cf. administrators studio). */}
      <EdgePermissionGate permission="platform:subscriptions:create">
        <EdgeFormModal
          open={createDraftOpen}
          onOpenChange={setCreateDraftOpen}
          title="Créer un abonnement brouillon"
          size="lg"
          onSubmit={() => createDraft.mutate()}
          submitting={createDraft.isPending}
          submitLabel="Créer un brouillon"
          error={
            createDraft.isError
              ? ((createDraft.error as EdgeApiError)?.message ??
                  "La création a échoué")
              : null
          }
          testId="create-draft-form"
        >
          <Field label="Compte" required>
            <ListOrUuidField
              value={draftForm.accountId}
              onChange={(v) =>
                setDraftForm((s) => ({ ...s, accountId: v }))
              }
              options={accountPickOptions}
              placeholder="Sélectionner un compte"
              fallbackPlaceholder="ID du compte"
              required
            />
          </Field>
          <Field label="Verticale" required>
            <ListOrUuidField
              value={draftForm.productId}
              onChange={(v) =>
                setDraftForm((s) => ({
                  ...s,
                  productId: v,
                  planId: "",
                  packageId: "",
                }))
              }
              options={productPickOptions}
              placeholder="Sélectionner une verticale"
              fallbackPlaceholder="ID de la verticale"
              required
            />
          </Field>
          <Field label="Plan" hint="Facultatif — choisissez un plan commercial publié">
            <ListOrUuidField
              value={draftForm.planId}
              onChange={(v) => {
                const plan = planPickOptions.find((p) => p.id === v);
                setDraftForm((s) => ({
                  ...s,
                  planId: v,
                  planCode: plan?.code ?? (v ? s.planCode : ""),
                }));
              }}
              options={planPickOptions}
              placeholder="Sélectionner un plan"
              fallbackPlaceholder="ID du plan"
            />
          </Field>
          <Field
            label="Code du plan"
            hint="Code de lancement, ex. SYNTIX_LITE / OKAPI_REST_STARTER"
          >
            <Input
              value={draftForm.planCode}
              onChange={(e) =>
                setDraftForm((s) => ({ ...s, planCode: e.target.value }))
              }
              placeholder="Code du plan"
            />
          </Field>
          <Field label="Pack">
            <ListOrUuidField
              value={draftForm.packageId}
              onChange={(v) =>
                setDraftForm((s) => ({ ...s, packageId: v }))
              }
              options={packagePickOptions}
              placeholder="Sélectionner un pack"
              fallbackPlaceholder="ID du pack"
            />
          </Field>
          <Field label="Contrat">
            <ListOrUuidField
              value={draftForm.contractId}
              onChange={(v) =>
                setDraftForm((s) => ({ ...s, contractId: v }))
              }
              options={contractPickOptions}
              placeholder="Sélectionner un contrat"
              fallbackPlaceholder="ID du contrat"
            />
          </Field>
          <Field label="Devise">
            <Input
              value={draftForm.currency}
              onChange={(e) =>
                setDraftForm((s) => ({ ...s, currency: e.target.value }))
              }
              placeholder="USD"
            />
          </Field>
          <Field label="Fréquence de facturation">
            <Select
              value={draftForm.billingFrequency}
              onChange={(e) =>
                setDraftForm((s) => ({
                  ...s,
                  billingFrequency: e.target.value,
                }))
              }
            >
              <option value="">Sélectionner une fréquence</option>
              {BILLING_FREQUENCY_OPTIONS.map((freq) => (
                <option key={freq} value={freq}>
                  {freq}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
        <EdgeFormModal
          open={handoffOpen}
          onOpenChange={setHandoffOpen}
          title="Créer depuis une passation"
          onSubmit={() => fromHandoff.mutate()}
          submitting={fromHandoff.isPending}
          submitLabel="Créer depuis une passation"
          error={
            fromHandoff.isError
              ? ((fromHandoff.error as EdgeApiError)?.message ??
                  "La création depuis la passation a échoué")
              : null
          }
          testId="create-handoff-form"
        >
          <Field label="Passation commerciale P4" required>
            <ListOrUuidField
              value={handoffId}
              onChange={setHandoffId}
              options={handoffPickOptions}
              placeholder="Sélectionner une passation commerciale"
              fallbackPlaceholder="UUID de la passation"
              required
            />
          </Field>
          <Checkbox
            checked={acceptHandoff}
            onChange={(e) => setAcceptHandoff(e.target.checked)}
          >
            Accepter la passation à la création
          </Checkbox>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:subscriptions:change_plan">
        <EdgeFormModal
          open={changeOpen}
          onOpenChange={setChangeOpen}
          title="Créer une demande de changement"
          onSubmit={() => createChange.mutate()}
          submitting={createChange.isPending}
          submitLabel="Créer un changement"
          error={
            createChange.isError
              ? ((createChange.error as EdgeApiError)?.message ??
                  "La création du changement a échoué")
              : null
          }
          testId="create-change-form"
        >
          <input
            className={fieldControlClass}
            placeholder="Type de changement"
            value={changeForm.changeType}
            onChange={(e) =>
              setChangeForm((s) => ({ ...s, changeType: e.target.value }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Fréquence de facturation proposée"
            value={changeForm.billingFrequency}
            onChange={(e) =>
              setChangeForm((s) => ({
                ...s,
                billingFrequency: e.target.value,
              }))
            }
          />
          <input
            className={fieldControlClass + " sm:col-span-2"}
            placeholder="Motif (facultatif)"
            value={changeForm.reason}
            onChange={(e) =>
              setChangeForm((s) => ({ ...s, reason: e.target.value }))
            }
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:subscriptions:manage_trials">
        <EdgeFormModal
          open={trialOpen}
          onOpenChange={setTrialOpen}
          title="Démarrer un essai"
          onSubmit={() => startTrial.mutate()}
          submitting={startTrial.isPending}
          submitLabel="Démarrer un essai"
          error={
            startTrial.isError
              ? ((startTrial.error as EdgeApiError)?.message ??
                  "Le démarrage de l’essai a échoué")
              : null
          }
          testId="start-trial-form"
        >
          <ListOrUuidField
            value={trialForm.accountId}
            onChange={(v) =>
              setTrialForm((s) => ({ ...s, accountId: v }))
            }
            options={accountPickOptions}
            placeholder="Sélectionner un compte"
            fallbackPlaceholder="ID du compte"
            required
          />
          <ListOrUuidField
            value={trialForm.productId}
            onChange={(v) =>
              setTrialForm((s) => ({ ...s, productId: v }))
            }
            options={productPickOptions}
            placeholder="Sélectionner une verticale"
            fallbackPlaceholder="ID de la verticale"
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Durée (jours)"
            value={trialForm.durationDays}
            onChange={(e) =>
              setTrialForm((s) => ({ ...s, durationDays: e.target.value }))
            }
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:subscriptions:suspend">
        <EdgeFormModal
          open={suspendOpen}
          onOpenChange={setSuspendOpen}
          title="Mettre en pause"
          onSubmit={() => suspendSub.mutate()}
          submitting={suspendSub.isPending}
          submitLabel="Confirmer la pause"
          error={
            suspendSub.isError
              ? ((suspendSub.error as EdgeApiError)?.message ?? "La mise en pause a échoué")
              : null
          }
          testId="suspend-form"
        >
          <input
            className={fieldControlClass}
            placeholder="ID de l’abonnement"
            value={suspendForm.subscriptionId}
            onChange={(e) =>
              setSuspendForm((s) => ({
                ...s,
                subscriptionId: e.target.value,
              }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Motif (obligatoire)"
            value={suspendForm.reason}
            onChange={(e) =>
              setSuspendForm((s) => ({ ...s, reason: e.target.value }))
            }
            required
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:subscriptions:reactivate">
        <EdgeFormModal
          open={resumeOpen}
          onOpenChange={setResumeOpen}
          title="Reprendre"
          onSubmit={() => {
            if (!resumeForm.confirm) {
              setResumeForm((s) => ({ ...s, confirm: true }));
              return;
            }
            resumeSub.mutate();
          }}
          submitting={resumeSub.isPending}
          submitLabel={
            resumeForm.confirm ? "Confirmer la reprise" : "Reprendre…"
          }
          error={
            resumeSub.isError
              ? ((resumeSub.error as EdgeApiError)?.message ??
                  "La reprise a échoué")
              : null
          }
          testId="resume-form"
        >
          <input
            className={fieldControlClass}
            placeholder="ID de l’abonnement"
            value={resumeForm.subscriptionId}
            onChange={(e) =>
              setResumeForm((s) => ({
                ...s,
                subscriptionId: e.target.value,
                confirm: false,
              }))
            }
            required
          />
          {resumeForm.confirm ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                setResumeForm((s) => ({ ...s, confirm: false }))
              }
            >
              Retour
            </Button>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:subscriptions:cancel">
        <EdgeFormModal
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Annuler"
          onSubmit={() => {
            if (!cancelForm.confirm) {
              setCancelForm((s) => ({ ...s, confirm: true }));
              return;
            }
            cancelSub.mutate();
          }}
          submitting={cancelSub.isPending}
          submitLabel={
            cancelForm.confirm ? "Confirmer l’annulation" : "Annuler…"
          }
          error={
            cancelSub.isError
              ? ((cancelSub.error as EdgeApiError)?.message ??
                  "L’annulation a échoué")
              : null
          }
          testId="cancel-form"
        >
          <input
            className={fieldControlClass}
            placeholder="ID de l’abonnement"
            value={cancelForm.subscriptionId}
            onChange={(e) =>
              setCancelForm((s) => ({
                ...s,
                subscriptionId: e.target.value,
                confirm: false,
              }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Motif (obligatoire)"
            value={cancelForm.reason}
            onChange={(e) =>
              setCancelForm((s) => ({
                ...s,
                reason: e.target.value,
                confirm: false,
              }))
            }
            required
          />
          {cancelForm.confirm ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                setCancelForm((s) => ({ ...s, confirm: false }))
              }
            >
              Retour
            </Button>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:subscriptions:manage_integrations">
        <EdgeFormModal
          open={requestBillingOpen}
          onOpenChange={setRequestBillingOpen}
          title="Demander la coordination de facturation"
          onSubmit={() => hubRequestBilling.mutate()}
          submitting={hubRequestBilling.isPending}
          submitLabel="Demander la coordination"
          testId="request-billing-form"
        >
          <input
            className={fieldControlClass}
            placeholder="ID de l’abonnement"
            value={billingHub.subscriptionId}
            onChange={(e) =>
              setBillingHub((s) => ({
                ...s,
                subscriptionId: e.target.value,
              }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Réf. du compte de facturation (facultatif)"
            value={billingHub.billingAccountRef}
            onChange={(e) =>
              setBillingHub((s) => ({
                ...s,
                billingAccountRef: e.target.value,
              }))
            }
          />
        </EdgeFormModal>
        <EdgeFormModal
          open={confirmBillingOpen}
          onOpenChange={setConfirmBillingOpen}
          title="Confirmer la coordination de facturation"
          onSubmit={() => hubConfirmBilling.mutate()}
          submitting={hubConfirmBilling.isPending}
          submitLabel="Confirmer la coordination"
          error={
            hubConfirmBilling.isError || hubRequestBilling.isError
              ? (((hubConfirmBilling.error ?? hubRequestBilling.error) as
                  | EdgeApiError
                  | undefined)?.message ?? "L’action de facturation a échoué")
              : null
          }
          testId="confirm-billing-form"
        >
          <input
            className={fieldControlClass}
            placeholder="ID de l’abonnement"
            value={billingHub.subscriptionId}
            onChange={(e) =>
              setBillingHub((s) => ({
                ...s,
                subscriptionId: e.target.value,
              }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="ID de coordination"
            value={billingHub.coordinationId}
            onChange={(e) =>
              setBillingHub((s) => ({
                ...s,
                coordinationId: e.target.value,
              }))
            }
            required
          />
        </EdgeFormModal>
        <EdgeFormModal
          open={requestProvOpen}
          onOpenChange={setRequestProvOpen}
          title="Demander le provisionnement"
          onSubmit={() => hubRequestProvisioning.mutate()}
          submitting={hubRequestProvisioning.isPending}
          submitLabel="Demander le provisionnement"
          testId="request-provisioning-form"
        >
          <input
            className={fieldControlClass}
            placeholder="ID de l’abonnement"
            value={provisioningHub.subscriptionId}
            onChange={(e) =>
              setProvisioningHub((s) => ({
                ...s,
                subscriptionId: e.target.value,
              }))
            }
            required
          />
        </EdgeFormModal>
        <EdgeFormModal
          open={completeProvOpen}
          onOpenChange={setCompleteProvOpen}
          title="Terminer le provisionnement"
          onSubmit={() => hubCompleteProvisioning.mutate()}
          submitting={hubCompleteProvisioning.isPending}
          submitLabel="Terminer le provisionnement"
          error={
            hubCompleteProvisioning.isError ||
            hubRequestProvisioning.isError
              ? (((hubCompleteProvisioning.error ??
                  hubRequestProvisioning.error) as
                  | EdgeApiError
                  | undefined)?.message ?? "L’action de provisionnement a échoué")
              : null
          }
          testId="complete-provisioning-form"
        >
          <input
            className={fieldControlClass}
            placeholder="ID de l’abonnement"
            value={provisioningHub.subscriptionId}
            onChange={(e) =>
              setProvisioningHub((s) => ({
                ...s,
                subscriptionId: e.target.value,
              }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="ID de la demande"
            value={provisioningHub.reqId}
            onChange={(e) =>
              setProvisioningHub((s) => ({ ...s, reqId: e.target.value }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Réf. du locataire (facultatif)"
            value={provisioningHub.tenantRef}
            onChange={(e) =>
              setProvisioningHub((s) => ({
                ...s,
                tenantRef: e.target.value,
              }))
            }
          />
        </EdgeFormModal>
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}

function pickMetric(
  source: Record<string, unknown> | undefined,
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

function MetricCard({
  label,
  value,
}: {
  label: string;
  value: number | null;
}) {
  return (
    <div className="rounded-xl border border-border/70 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={
          value == null
            ? "mt-2 type-md text-[var(--text-muted)]"
            : "mt-2 font-display text-3xl tabular-nums"
        }
      >
        {value == null ? "Indisponible" : value}
      </p>
    </div>
  );
}

function SubscriptionPicker({
  subs,
  value,
  onChange,
}: {
  subs: Record<string, unknown>[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <Select
      className="max-w-md"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Sélectionner un abonnement</option>
      {subs.map((s) => (
        <option key={String(s.id)} value={String(s.id)}>
          {String(s.subscriptionNumber ?? s.id)} · {String(s.status)}
        </option>
      ))}
    </Select>
  );
}

function SubscriptionLinkList({ subs }: { subs: Record<string, unknown>[] }) {
  if (!subs.length) return <EdgeEmptyState title="Aucun abonnement" />;
  return (
    <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
      {subs.map((s) => (
        <li key={String(s.id)} className="p-4">
          <Link
            href={`/edge/subscriptions/${String(s.id)}`}
            className="text-sm font-medium hover:underline"
          >
            Ouvrir l’espace · {String(s.subscriptionNumber ?? s.id)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function DriftScanActions() {
  const [report, setReport] = useState<Record<string, unknown> | null>(null);
  const scan = useMutation({
    mutationFn: async (remediateBb: boolean) => {
      const { data } = await edgeApi.scanSubscriptionEntitlementDrift({
        remediateBb,
        limit: 50,
        status: "ACTIVE",
      });
      return data as Record<string, unknown>;
    },
    onSuccess: (data) => setReport(data),
  });

  return (
    <div className="space-y-2 rounded-xl border border-border/70 p-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={scan.isPending}
          onClick={() => scan.mutate(false)}
        >
          Analyser la dérive des droits
        </Button>
        <Button
          size="sm"
          disabled={scan.isPending}
          onClick={() => scan.mutate(true)}
        >
          Analyser et corriger le BB
        </Button>
      </div>
      {report ? (
        <p className="text-xs text-muted-foreground font-mono">
          analysés={String(report.scanned ?? 0)} en dérive=
          {String(report.driftedCount ?? 0)} corrigés=
          {String(report.remediatedCount ?? 0)}
          {report.alert
            ? ` · alerte=${JSON.stringify(report.alert)}`
            : ""}
        </p>
      ) : null}
      {scan.isError ? (
        <p className="text-xs text-destructive">
          {(scan.error as Error)?.message ?? "L’analyse de dérive a échoué"}
        </p>
      ) : null}
    </div>
  );
}

function EntityList({
  items,
  labelKey,
}: {
  items: Record<string, unknown>[];
  labelKey: string;
}) {
  return (
    <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
      {items.map((item) => (
        <li key={String(item.id)} className="flex gap-3 p-4 text-sm">
          <span className="font-medium">{String(item[labelKey] ?? item.id)}</span>
          {item.status ? (
            <Badge tone="default">{String(item.status)}</Badge>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function HonestAnalytics({
  analytics,
  overview,
}: {
  analytics?: { label?: string; disclaimer?: string; recognizedRevenue?: unknown };
  overview?: Record<string, unknown>;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Abonnements"
          value={pickMetric(overview, ["total", "subscriptionsTotal"])}
        />
        <MetricCard
          label="Essais"
          value={pickMetric(overview, ["trials", "trialCount"])}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {analytics?.disclaimer ??
          "Comptages contractuels uniquement — pas du revenu reconnu."}{" "}
        {analytics?.label ? (
          <Badge tone="default">{analytics.label}</Badge>
        ) : null}
        {analytics?.recognizedRevenue === null ? (
          <span className="ml-1">Revenu reconnu : pas encore communiqué par la facturation.</span>
        ) : null}
      </p>
    </div>
  );
}
