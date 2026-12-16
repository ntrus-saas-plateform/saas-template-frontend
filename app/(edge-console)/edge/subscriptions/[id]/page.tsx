"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { fieldControlClass } from "@/components/ui/field-control";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type Section =
  | "general"
  | "items"
  | "entitlements"
  | "association"
  | "integrations"
  | "changes"
  | "timeline";

function asRecordList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (!data || typeof data !== "object") return [];
  const obj = data as { data?: unknown; items?: unknown };
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj.items)) return obj.items as Record<string, unknown>[];
  if (obj.data && typeof obj.data === "object") {
    const inner = obj.data as { items?: unknown };
    if (Array.isArray(inner.items)) return inner.items as Record<string, unknown>[];
  }
  return [];
}

export default function SubscriptionWorkspacePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const queryClient = useQueryClient();
  const { permissions } = useEdgePlatform();
  const [section, setSection] = useState<Section>("general");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [pauseReason, setPauseReason] = useState("");
  const [pauseConfirmOpen, setPauseConfirmOpen] = useState(false);
  const [resumeConfirmOpen, setResumeConfirmOpen] = useState(false);
  const [terminateReason, setTerminateReason] = useState("");
  const [coordinationId, setCoordinationId] = useState("");
  const [billingAccountRef, setBillingAccountRef] = useState("");
  const [provisioningReqId, setProvisioningReqId] = useState("");
  const [completeTenantRef, setCompleteTenantRef] = useState("");
  const [bindTenantRef, setBindTenantRef] = useState("");
  const [executeChangeConfirmId, setExecuteChangeConfirmId] = useState<
    string | null
  >(null);
  const [scheduleAtByChange, setScheduleAtByChange] = useState<
    Record<string, string>
  >({});
  const [lastReconcile, setLastReconcile] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [lastChangeExec, setLastChangeExec] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [changeForm, setChangeForm] = useState({
    changeType: "PLAN_CHANGE",
    planCode: "SYNTIX_PROFESSIONAL",
    offerRef: "",
    billingFrequency: "",
    reason: "",
  });
  const [bindOpen, setBindOpen] = useState(false);
  const [requestBillingOpen, setRequestBillingOpen] = useState(false);
  const [confirmBillingOpen, setConfirmBillingOpen] = useState(false);
  const [requestProvOpen, setRequestProvOpen] = useState(false);
  const [completeProvOpen, setCompleteProvOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);

  const workspaceQuery = useQuery({
    queryKey: ["edge", "subscriptions", "workspace", id],
    queryFn: async () => {
      const { data } = await edgeApi.getSubscriptionWorkspace(id);
      return data;
    },
    enabled: Boolean(id),
  });

  const historyQuery = useQuery({
    queryKey: ["edge", "subscriptions", "history", id],
    queryFn: async () => {
      const { data } = await edgeApi.getSubscriptionHistory(id);
      return data;
    },
    enabled: Boolean(id) && section === "timeline",
  });

  const entitlementsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "entitlements", id],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptionEntitlements(id);
      return data;
    },
    enabled: Boolean(id) && section === "entitlements",
  });

  const changesQuery = useQuery({
    queryKey: ["edge", "subscriptions", "changes", id],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptionChanges(id);
      return data;
    },
    enabled: Boolean(id) && section === "changes",
  });

  const billingCoordQuery = useQuery({
    queryKey: ["edge", "subscriptions", "billing-coordination", id],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptionBillingCoordination(id);
      return data;
    },
    enabled: Boolean(id) && section === "integrations",
    retry: false,
  });

  const provisioningListQuery = useQuery({
    queryKey: ["edge", "subscriptions", "provisioning-list", id],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptionProvisioning(id);
      return data;
    },
    enabled: Boolean(id),
    retry: false,
  });

  const provisioningJobsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "provisioning-jobs", id],
    queryFn: async () => {
      const { data } = await edgeApi.listProvisioningJobsBySubscription(id);
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(id) && section === "integrations",
    retry: false,
  });

  const suspensionsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "suspensions", id],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptionSuspensions(id);
      return data;
    },
    enabled: Boolean(id) && section === "general",
    retry: false,
  });

  const cancellationsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "cancellations", id],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptionCancellations(id);
      return data;
    },
    enabled: Boolean(id) && section === "general",
    retry: false,
  });

  const invalidateWorkspace = () =>
    void queryClient.invalidateQueries({
      queryKey: ["edge", "subscriptions", "workspace", id],
    });

  const submitMutation = useMutation({
    mutationFn: () => edgeApi.submitSubscription(id),
    onSuccess: invalidateWorkspace,
  });

  const approveMutation = useMutation({
    mutationFn: () => edgeApi.approveSubscription(id),
    onSuccess: invalidateWorkspace,
  });

  const activateMutation = useMutation({
    mutationFn: () => edgeApi.activateSubscription(id),
    onSuccess: invalidateWorkspace,
  });

  const requestActivationMutation = useMutation({
    mutationFn: () => edgeApi.requestSubscriptionActivation(id),
    onSuccess: invalidateWorkspace,
  });

  const pauseMutation = useMutation({
    mutationFn: (reason: string) =>
      edgeApi.suspendSubscription(id, { reason }),
    onSuccess: () => {
      setPauseConfirmOpen(false);
      setPauseReason("");
      invalidateWorkspace();
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => edgeApi.reactivateSubscription(id),
    onSuccess: () => {
      setResumeConfirmOpen(false);
      invalidateWorkspace();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => edgeApi.cancelSubscription(id, { reason: cancelReason }),
    onSuccess: () => {
      setCancelConfirmOpen(false);
      setCancelReason("");
      invalidateWorkspace();
    },
  });

  const terminateMutation = useMutation({
    mutationFn: () =>
      edgeApi.terminateSubscription(id, {
        reason: terminateReason || undefined,
      }),
    onSuccess: invalidateWorkspace,
  });

  const publishEntitlements = useMutation({
    mutationFn: () => edgeApi.publishSubscriptionEntitlements(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions", "entitlements", id],
      });
      invalidateWorkspace();
    },
  });

  const calculateEntitlements = useMutation({
    mutationFn: () => edgeApi.calculateSubscriptionEntitlements(id),
    onSuccess: () => void entitlementsQuery.refetch(),
  });

  const tenantsQuery = useQuery({
    queryKey: ["edge", "tenants", "pick-for-association"],
    queryFn: async () => {
      const { data } = await edgeApi.listTenants({ limit: 100 });
      return data;
    },
    enabled: Boolean(id) && (section === "association" || section === "integrations"),
    retry: false,
  });

  const associationsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "associations", id],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptionTenantAssociations(id);
      return data ?? [];
    },
    enabled: Boolean(id) && section === "association",
    retry: false,
  });

  const reconcileEntitlements = useMutation({
    mutationFn: async (remediateBb?: boolean) => {
      const { data } = await edgeApi.reconcileSubscriptionEntitlements(id, {
        remediateBb,
      });
      return data;
    },
    onSuccess: (data) => {
      setLastReconcile((data as Record<string, unknown>) ?? null);
      void entitlementsQuery.refetch();
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions", "associations", id],
      });
      invalidateWorkspace();
    },
  });

  const bindAssociationMutation = useMutation({
    mutationFn: async () => {
      const { data } = await edgeApi.bindSubscriptionTenantAssociation(id, {
        productTenantRef: bindTenantRef.trim(),
        supersedeExisting: true,
      });
      return data;
    },
    onSuccess: () => {
      setBindOpen(false);
      setBindTenantRef("");
      void associationsQuery.refetch();
      invalidateWorkspace();
    },
  });

  const closeAssociationMutation = useMutation({
    mutationFn: async (associationId?: string) => {
      const { data } = await edgeApi.closeSubscriptionTenantAssociation(id, {
        associationId,
        reason: "operator_close",
      });
      return data;
    },
    onSuccess: () => {
      void associationsQuery.refetch();
      invalidateWorkspace();
    },
  });

  const requestBillingMutation = useMutation({
    mutationFn: () =>
      edgeApi.requestSubscriptionBillingCoordination(id, {
        billingAccountRef: billingAccountRef || undefined,
      }),
    onSuccess: () => {
      setRequestBillingOpen(false);
      void billingCoordQuery.refetch();
      invalidateWorkspace();
    },
  });

  const confirmBillingMutation = useMutation({
    mutationFn: () =>
      edgeApi.confirmSubscriptionBillingCoordination(id, coordinationId),
    onSuccess: () => {
      setConfirmBillingOpen(false);
      void billingCoordQuery.refetch();
      invalidateWorkspace();
    },
  });

  const requestProvisioningMutation = useMutation({
    mutationFn: () => edgeApi.requestSubscriptionProvisioning(id),
    onSuccess: () => {
      setRequestProvOpen(false);
      void provisioningListQuery.refetch();
      invalidateWorkspace();
    },
  });

  const completeProvisioningMutation = useMutation({
    mutationFn: () =>
      edgeApi.completeSubscriptionProvisioning(id, provisioningReqId, {
        tenantRef: completeTenantRef || undefined,
      }),
    onSuccess: () => {
      setCompleteProvOpen(false);
      void provisioningListQuery.refetch();
      invalidateWorkspace();
    },
  });

  const processProvisioningJobsMutation = useMutation({
    mutationFn: () => edgeApi.processProvisioningJobs({ limit: 10 }),
    onSuccess: () => {
      void provisioningJobsQuery.refetch();
      void provisioningListQuery.refetch();
      invalidateWorkspace();
    },
  });

  const createChangeMutation = useMutation({
    mutationFn: () => {
      const proposedConfig: Record<string, unknown> = {};
      if (changeForm.billingFrequency.trim()) {
        proposedConfig.billingFrequency = changeForm.billingFrequency.trim();
      }
      if (
        changeForm.changeType === "PLAN_CHANGE" &&
        changeForm.planCode.trim()
      ) {
        proposedConfig.planCode = changeForm.planCode.trim();
        proposedConfig.offerRef = changeForm.planCode.trim();
      }
      if (
        (changeForm.changeType === "ADDON_ADD" ||
          changeForm.changeType === "ADDON_REMOVE") &&
        changeForm.offerRef.trim()
      ) {
        proposedConfig.offerRef = changeForm.offerRef.trim();
      }
      return edgeApi.createSubscriptionChange(id, {
        changeType: changeForm.changeType,
        proposedConfig: Object.keys(proposedConfig).length
          ? proposedConfig
          : undefined,
        reason: changeForm.reason || undefined,
      });
    },
    onSuccess: () => {
      setChangeOpen(false);
      setChangeForm((s) => ({
        ...s,
        reason: "",
        billingFrequency: "",
        offerRef: "",
      }));
      void changesQuery.refetch();
    },
  });

  const approveChangeMutation = useMutation({
    mutationFn: (changeId: string) =>
      edgeApi.approveSubscriptionChange(id, changeId),
    onSuccess: () => void changesQuery.refetch(),
  });

  const rejectChangeMutation = useMutation({
    mutationFn: (changeId: string) =>
      edgeApi.rejectSubscriptionChange(id, changeId),
    onSuccess: () => void changesQuery.refetch(),
  });

  const scheduleChangeMutation = useMutation({
    mutationFn: ({
      changeId,
      executeAt,
    }: {
      changeId: string;
      executeAt: string;
    }) => edgeApi.scheduleSubscriptionChange(id, changeId, { executeAt }),
    onSuccess: () => void changesQuery.refetch(),
  });

  const executeChangeMutation = useMutation({
    mutationFn: async (changeId: string) => {
      const { data } = await edgeApi.executeSubscriptionChange(id, changeId);
      return data;
    },
    onSuccess: (data) => {
      setExecuteChangeConfirmId(null);
      setLastChangeExec((data as Record<string, unknown>) ?? null);
      void changesQuery.refetch();
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions", "associations", id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "subscriptions", "entitlements", id],
      });
      invalidateWorkspace();
    },
  });

  const createRenewalMutation = useMutation({
    mutationFn: () => edgeApi.createSubscriptionRenewal(id),
    onSuccess: invalidateWorkspace,
  });

  const canUpdate = hasEdgePermission(
    permissions,
    "platform:subscriptions:update",
  );
  const canApprove = hasEdgePermission(
    permissions,
    "platform:subscriptions:approve",
  );
  const canActivate = hasEdgePermission(
    permissions,
    "platform:subscriptions:activate",
  );
  const canSuspend = hasEdgePermission(
    permissions,
    "platform:subscriptions:suspend",
  );
  const canReactivate = hasEdgePermission(
    permissions,
    "platform:subscriptions:reactivate",
  );
  const canCancel = hasEdgePermission(
    permissions,
    "platform:subscriptions:cancel",
  );
  const canTerminate = hasEdgePermission(
    permissions,
    "platform:subscriptions:terminate",
  );
  const canIntegrations = hasEdgePermission(
    permissions,
    "platform:subscriptions:manage_integrations",
  );
  const canChangePlan = hasEdgePermission(
    permissions,
    "platform:subscriptions:change_plan",
  );
  const canRenew = hasEdgePermission(permissions, "platform:subscriptions:renew");
  const canReconcile = hasEdgePermission(
    permissions,
    "platform:subscriptions:reconcile_entitlements",
  );
  const canReadAssociations = hasEdgePermission(
    permissions,
    "platform:subscriptions:read_associations",
  );
  const canManageAssociations = hasEdgePermission(
    permissions,
    "platform:subscriptions:manage_associations",
  );

  const gates = useMemo(() => {
    const sub = (workspaceQuery.data as { subscription?: Record<string, unknown> })
      ?.subscription;
    if (!sub) return null;
    return {
      commercialValidated: Boolean(sub.commercialValidated),
      provisioningRequired: Boolean(sub.provisioningRequired),
      provisioningConfirmed: Boolean(sub.provisioningConfirmed),
      billingRequired: Boolean(sub.billingRequired),
      billingConfirmed: Boolean(sub.billingConfirmed),
    };
  }, [workspaceQuery.data]);

  const activationBlocked = useMemo(() => {
    if (!gates) return true;
    if (!gates.commercialValidated) return true;
    if (gates.provisioningRequired && !gates.provisioningConfirmed) return true;
    if (gates.billingRequired && !gates.billingConfirmed) return true;
    return false;
  }, [gates]);

  if (workspaceQuery.isLoading) {
    return <EdgeLoadingState label="Chargement de l’espace abonnement…" />;
  }
  if (workspaceQuery.isError) {
    return (
      <EdgeErrorState
        error={workspaceQuery.error}
        onRetry={() => void workspaceQuery.refetch()}
      />
    );
  }

  const data = (workspaceQuery.data ?? {}) as {
    subscription?: Record<string, unknown>;
    items?: Record<string, unknown>[];
    latestEntitlements?: Record<string, unknown> | null;
    timeline?: Record<string, unknown>[];
    statusHistory?: Record<string, unknown>[];
    associations?: Record<string, unknown>[];
    activeAssociation?: Record<string, unknown> | null;
  };

  const sub = data.subscription ?? {};
  const status = String(sub.status ?? "");
  const meta =
    sub.metadata && typeof sub.metadata === "object"
      ? (sub.metadata as Record<string, unknown>)
      : {};

  const billingCoordRows = billingCoordQuery.isSuccess
    ? asRecordList(billingCoordQuery.data)
    : [];
  const provisioningRows = provisioningListQuery.isSuccess
    ? asRecordList(provisioningListQuery.data)
    : [];
  const suspensionRows = suspensionsQuery.isSuccess
    ? asRecordList(suspensionsQuery.data)
    : [];
  const cancellationRows = cancellationsQuery.isSuccess
    ? asRecordList(cancellationsQuery.data)
    : [];

  const changeRows = asRecordList(changesQuery.data);

  const provisioningIdOptions = provisioningRows
    .map((row) => String(row.id ?? "").trim())
    .filter((id) => id.length >= 8)
    .map((id) => {
      const row = provisioningRows.find((r) => String(r.id) === id);
      return {
        id,
        label: `${id.slice(0, 8)}… · ${String(row?.status ?? row?.outcome ?? "request")}`,
      };
    });

  const billingCoordinationIdOptions = billingCoordRows
    .map((row) => String(row.id ?? "").trim())
    .filter((id) => id.length >= 8)
    .map((id) => {
      const row = billingCoordRows.find((r) => String(r.id) === id);
      return {
        id,
        label: `${id.slice(0, 8)}… · ${String(row?.status ?? "coordination")}`,
      };
    });

  const tenantPage = tenantsQuery.data as
    | { items?: Array<Record<string, unknown>> }
    | Array<Record<string, unknown>>
    | undefined;
  const tenantItems = Array.isArray(tenantPage)
    ? tenantPage
    : (tenantPage?.items ?? []);
  const tenantPickOptions = tenantItems
    .map((t) => {
      const productTenantId = String(t.productTenantId ?? "").trim();
      const edgeId = String(t.id ?? "").trim();
      const ref = productTenantId || (edgeId ? `edge:${edgeId}` : "");
      if (!ref) return null;
      const label = `${String(t.displayName ?? t.tenantCode ?? ref).slice(0, 40)} · ${ref.slice(0, 8)}…`;
      return { id: ref, label };
    })
    .filter((o): o is { id: string; label: string } => Boolean(o));

  const completedProvisioning = provisioningRows.find(
    (row) =>
      String(row.outcome ?? row.status ?? "").toUpperCase() === "COMPLETE" ||
      Boolean(row.completedAt),
  );
  const tenantRefRaw =
    sub.tenantRef ??
    meta.tenantRef ??
    meta.tenant_id ??
    completedProvisioning?.tenantRef;
  const linkedTenantRef =
    tenantRefRaw != null && String(tenantRefRaw).trim()
      ? String(tenantRefRaw).trim()
      : "";
  const provisioningRequestIdRaw =
    sub.provisioningRequestId ??
    meta.provisioningRequestId ??
    completedProvisioning?.id;
  const provisioningRequestId =
    provisioningRequestIdRaw != null && String(provisioningRequestIdRaw).trim()
      ? String(provisioningRequestIdRaw).trim()
      : "";

  const canPause =
    canSuspend &&
    (status === "ACTIVE" || status === "PAST_DUE" || status === "TRIALING");
  const canResume =
    canReactivate && (status === "SUSPENDED" || status === "PAST_DUE");

  return (
    <EdgePermissionGate permission="platform:subscriptions:read">
      <div className="space-y-[var(--space-6)]">
        <header className="space-y-[var(--space-2)]">
          <Link
            href="/edge/subscriptions"
            className="text-xs text-[var(--text-secondary)] hover:underline"
          >
            ← Console des abonnements
          </Link>
          <h1 className="font-display text-3xl tracking-tight">
            {String(sub.subscriptionNumber ?? "Abonnement")}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {status} · {String(sub.currency ?? "—")} · Compte{" "}
            {sub.accountId ? (
              <Link
                href={`/edge/customers/${encodeURIComponent(String(sub.accountId))}`}
                className="text-[var(--primary)] underline-offset-2 hover:underline"
              >
                {String(sub.accountId)}
              </Link>
            ) : (
              "—"
            )}
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {linkedTenantRef ? (
              <Link
                href={`/edge/tenants/${encodeURIComponent(linkedTenantRef)}`}
                className="text-[var(--primary)] underline-offset-2 hover:underline"
              >
                Ouvrir le locataire →
              </Link>
            ) : null}
            {provisioningRequestId ? (
              <Link
                href={`/edge/provisioning-requests/${encodeURIComponent(provisioningRequestId)}`}
                className="text-[var(--primary)] underline-offset-2 hover:underline"
              >
                Demande de provisionnement →
              </Link>
            ) : null}
            <Link
              href="/edge/billing"
              className="text-[var(--primary)] underline-offset-2 hover:underline"
            >
              Console de facturation →
            </Link>
          </p>
        </header>

        <section className="grid gap-[var(--space-3)] sm:grid-cols-3">
          <GateCard
            label="Validé commercialement"
            ok={gates?.commercialValidated ?? false}
          />
          <GateCard
            label="Provisionnement confirmé"
            ok={
              gates?.provisioningRequired
                ? Boolean(gates.provisioningConfirmed)
                : true
            }
            pending={Boolean(gates?.provisioningRequired)}
          />
          <GateCard
            label="Facturation confirmée"
            ok={
              gates?.billingRequired ? Boolean(gates.billingConfirmed) : true
            }
            pending={Boolean(gates?.billingRequired)}
          />
        </section>

        {activationBlocked ? (
          <p className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/40 p-[var(--space-4)] text-sm text-[var(--text-secondary)]">
            L’activation est bloquée tant que toutes les conditions requises ne sont pas remplies. Confirmez la coordination du provisionnement et de la facturation depuis les systèmes intégrés (P6/P7) — cette interface ne traite pas de paiement et ne crée pas de locataire directement.
          </p>
        ) : null}

        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
          <h2 className="text-sm font-medium">Actions de cycle de vie</h2>
          <div className="flex flex-wrap gap-2">
            {canUpdate && status === "DRAFT" ? (
              <Button
                size="sm"
                variant="outline"
                disabled={submitMutation.isPending}
                onClick={() => submitMutation.mutate()}
              >
                Soumettre pour approbation
              </Button>
            ) : null}
            {canApprove && status === "PENDING_APPROVAL" ? (
              <Button
                size="sm"
                variant="outline"
                disabled={approveMutation.isPending}
                onClick={() => approveMutation.mutate()}
              >
                Approuver l’abonnement
              </Button>
            ) : null}
            {canActivate ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={requestActivationMutation.isPending}
                  onClick={() => requestActivationMutation.mutate()}
                >
                  Demander l’activation
                </Button>
                <Button
                  size="sm"
                  disabled={activateMutation.isPending || activationBlocked}
                  onClick={() => activateMutation.mutate()}
                >
                  Activer
                </Button>
              </>
            ) : null}
            {canRenew ? (
              <Button
                size="sm"
                variant="outline"
                disabled={createRenewalMutation.isPending}
                onClick={() => createRenewalMutation.mutate()}
              >
                Proposer un renouvellement
              </Button>
            ) : null}
            {canResume && !resumeConfirmOpen ? (
              <Button
                size="sm"
                variant="outline"
                disabled={resumeMutation.isPending}
                onClick={() => setResumeConfirmOpen(true)}
              >
                {status === "PAST_DUE" ? "Reprendre (sortir de la grâce)" : "Reprendre"}
              </Button>
            ) : null}
            {canPause && !pauseConfirmOpen ? (
              <Button
                size="sm"
                variant="ghost"
                disabled={pauseMutation.isPending}
                onClick={() => setPauseConfirmOpen(true)}
              >
                Mettre en pause
              </Button>
            ) : null}
            {canCancel && !cancelConfirmOpen ? (
              <Button
                size="sm"
                variant="ghost"
                disabled={cancelMutation.isPending}
                onClick={() => setCancelConfirmOpen(true)}
              >
                Annuler l’abonnement…
              </Button>
            ) : null}
            {canTerminate ? (
              <TerminateRow
                reason={terminateReason}
                onReason={setTerminateReason}
                pending={terminateMutation.isPending}
                onTerminate={() => terminateMutation.mutate()}
                error={terminateMutation.isError ? terminateMutation.error : null}
              />
            ) : null}
          </div>

          {pauseConfirmOpen ? (
            <ConfirmPanel
              title="Mettre l’abonnement en pause"
              description="Suspend la facturation et l’accès jusqu’à la reprise. Un motif est obligatoire."
              onBack={() => {
                setPauseConfirmOpen(false);
                setPauseReason("");
                pauseMutation.reset();
              }}
            >
              <input
                className={fieldControlClass}
                placeholder="Motif de la pause (obligatoire)"
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
              />
              {pauseMutation.isError ? (
                <ActionError error={pauseMutation.error} fallback="La mise en pause a échoué" />
              ) : null}
              <Button
                size="sm"
                disabled={pauseMutation.isPending || !pauseReason.trim()}
                onClick={() => pauseMutation.mutate(pauseReason.trim())}
              >
                Confirmer la pause
              </Button>
            </ConfirmPanel>
          ) : null}

          {resumeConfirmOpen ? (
            <ConfirmPanel
              title="Reprendre l’abonnement"
              description="Réactive un abonnement en pause ou en période de grâce."
              onBack={() => {
                setResumeConfirmOpen(false);
                resumeMutation.reset();
              }}
            >
              {resumeMutation.isError ? (
                <ActionError
                  error={resumeMutation.error}
                  fallback="La reprise a échoué"
                />
              ) : null}
              <Button
                size="sm"
                disabled={resumeMutation.isPending}
                onClick={() => resumeMutation.mutate()}
              >
                Confirmer la reprise
              </Button>
            </ConfirmPanel>
          ) : null}

          {cancelConfirmOpen ? (
            <ConfirmPanel
              title="Annuler l’abonnement"
              description="Planifie l’annulation selon la politique. Impossible d’annuler cette action depuis ce panneau."
              onBack={() => {
                setCancelConfirmOpen(false);
                setCancelReason("");
                cancelMutation.reset();
              }}
            >
              <input
                className={fieldControlClass}
                placeholder="Motif de l’annulation (obligatoire)"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              {cancelMutation.isError ? (
                <ActionError
                  error={cancelMutation.error}
                  fallback="L’annulation a échoué"
                />
              ) : null}
              <Button
                size="sm"
                variant="danger"
                disabled={cancelMutation.isPending || !cancelReason.trim()}
                onClick={() => cancelMutation.mutate()}
              >
                Confirmer l’annulation
              </Button>
            </ConfirmPanel>
          ) : null}

          <MutationErrors
            errors={[
              submitMutation,
              approveMutation,
              activateMutation,
              createRenewalMutation,
            ]}
          />
        </section>

        <nav className="flex flex-wrap gap-2 border-b border-border/60 pb-3">
          {(
            [
              ["general", "Général"],
              ["items", "Éléments"],
              ["entitlements", "Droits"],
              ["association", "Association au locataire"],
              ["integrations", "Facturation et provisionnement"],
              ["changes", "Changements"],
              ["timeline", "Chronologie"],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              size="sm"
              variant={section === key ? "default" : "ghost"}
              onClick={() => setSection(key)}
            >
              {label}
            </Button>
          ))}
        </nav>

        {section === "general" ? (
          <div className="space-y-4">
            <dl className="grid gap-3 rounded-xl border border-border/70 p-4 text-sm sm:grid-cols-2">
              <DetailField label="Verticale" value={String(sub.productId)} />
              <DetailField label="Plan" value={String(sub.planId ?? "—")} />
              <DetailField label="Pack" value={String(sub.packageId ?? "—")} />
              <DetailField
                label="Fréquence de facturation"
                value={String(sub.billingFrequency ?? "—")}
              />
              <DetailField label="Passation" value={String(sub.handoffId ?? "—")} />
              <DetailField label="Contrat" value={String(sub.contractId ?? "—")} />
              <DetailField
                label="Corrélation"
                value={String(sub.correlationId ?? "—")}
              />
            </dl>
            {suspensionsQuery.isSuccess ? (
              <RecordSection title="Suspensions" rows={suspensionRows} />
            ) : null}
            {cancellationsQuery.isSuccess ? (
              <RecordSection title="Annulations" rows={cancellationRows} />
            ) : null}
          </div>
        ) : null}

        {section === "items" ? (
          !(data.items ?? []).length ? (
            <EdgeEmptyState title="Aucun élément d’abonnement" />
          ) : (
            <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
              {(data.items ?? []).map((item) => (
                <li key={String(item.id)} className="p-4 text-sm">
                  <span className="font-medium">{String(item.itemType)}</span>
                  <span className="ml-2 text-muted-foreground">
                    {String(item.offerRef ?? "—")} · qté{" "}
                    {String(item.quantity ?? 1)}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : null}

        {section === "association" ? (
          <EdgePermissionGate permission="platform:subscriptions:read_associations">
            <div className="space-y-4">
              {!canReadAssociations ? null : null}
              {data.activeAssociation ? (
                <dl className="grid gap-3 rounded-xl border border-border/70 p-4 text-sm sm:grid-cols-2">
                  <DetailField
                    label="Statut"
                    value={String(
                      (data.activeAssociation as Record<string, unknown>)
                        .associationStatus ?? "—",
                    )}
                  />
                  <DetailField
                    label="Type"
                    value={String(
                      (data.activeAssociation as Record<string, unknown>)
                        .associationType ?? "—",
                    )}
                  />
                  <DetailField
                    label="Réf. du locataire de verticale"
                    value={String(
                      (data.activeAssociation as Record<string, unknown>)
                        .productTenantRef ?? "—",
                    )}
                  />
                  <DetailField
                    label="Emplacement d’environnement"
                    value={String(
                      (data.activeAssociation as Record<string, unknown>)
                        .environmentSlot ?? "DEFAULT",
                    )}
                  />
                </dl>
              ) : (
                <EdgeEmptyState title="Aucune association ACTIVE" />
              )}
              {canManageAssociations ? (
                <div className="rounded-xl border border-border/70 p-4">
                  <Button
                    size="sm"
                    onClick={() => {
                      bindAssociationMutation.reset();
                      setBindOpen(true);
                    }}
                    data-testid="bind-association-open"
                  >
                    Lier / remplacer
                  </Button>
                </div>
              ) : null}
              {associationsQuery.isLoading ? (
                <EdgeLoadingState label="Chargement des associations…" />
              ) : (
                <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                  {asRecordList(associationsQuery.data).map((row) => (
                    <li
                      key={String(row.id)}
                      className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm"
                    >
                      <span>
                        <Badge variant="outline">
                          {String(row.associationStatus)}
                        </Badge>{" "}
                        {String(row.associationType)} ·{" "}
                        <span className="font-mono text-xs">
                          {String(row.productTenantRef)}
                        </span>
                      </span>
                      {canManageAssociations &&
                      row.associationStatus === "ACTIVE" ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={closeAssociationMutation.isPending}
                          onClick={() =>
                            closeAssociationMutation.mutate(String(row.id))
                          }
                        >
                          Clôturer
                        </Button>
                      ) : null}
                    </li>
                  ))}
                  {!asRecordList(associationsQuery.data).length ? (
                    <li className="p-4 text-sm text-muted-foreground">
                      Aucun historique d’association
                    </li>
                  ) : null}
                </ul>
              )}
            </div>
          </EdgePermissionGate>
        ) : null}

        {section === "entitlements" ? (
          <EdgePermissionGate permission="platform:subscriptions:read_entitlements">
            <div className="space-y-4">
              <EdgePermissionGate permission="platform:subscriptions:publish_entitlements">
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={calculateEntitlements.isPending}
                    onClick={() => calculateEntitlements.mutate()}
                  >
                    Calculer l’instantané
                  </Button>
                  <Button
                    size="sm"
                    disabled={publishEntitlements.isPending}
                    onClick={() => publishEntitlements.mutate()}
                  >
                    Publier les droits
                  </Button>
                  {canReconcile ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={reconcileEntitlements.isPending}
                        onClick={() => reconcileEntitlements.mutate(false)}
                      >
                        Rapprocher Edge et le BB
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={reconcileEntitlements.isPending}
                        onClick={() => reconcileEntitlements.mutate(true)}
                      >
                        Rapprocher et corriger le BB
                      </Button>
                    </>
                  ) : null}
                </div>
              </EdgePermissionGate>
              {lastReconcile ? (
                <div className="rounded-xl border border-border/70 p-3 text-xs text-muted-foreground">
                  <p>
                    {String(lastReconcile.note ?? "Rapprochement terminé")}
                  </p>
                  {lastReconcile.bbDrift &&
                  typeof lastReconcile.bbDrift === "object" ? (
                    <p className="mt-1 font-mono">
                      Dérive BB :{" "}
                      {JSON.stringify(lastReconcile.bbDrift)}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {data.activeAssociation ? (
                <p className="text-xs text-muted-foreground">
                  Locataire actif associé :{" "}
                  <span className="font-mono">
                    {String(
                      (data.activeAssociation as Record<string, unknown>)
                        .productTenantRef ?? "—",
                    )}
                  </span>
                </p>
              ) : null}
              {data.latestEntitlements ? (
                <p className="text-xs text-muted-foreground">
                  Dernier instantané de l’espace v
                  {String(data.latestEntitlements.version ?? "—")}
                </p>
              ) : null}
              {entitlementsQuery.isLoading ? (
                <EdgeLoadingState label="Chargement des droits…" />
              ) : !(entitlementsQuery.data as unknown[] | undefined)?.length ? (
                <EdgeEmptyState title="Aucun instantané de droits" />
              ) : (
                <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                  {(
                    (entitlementsQuery.data as Record<string, unknown>[]) ?? []
                  ).map((snap) => (
                    <li key={String(snap.id)} className="p-4 text-sm">
                      v{String(snap.version)} · {String(snap.status ?? "—")}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </EdgePermissionGate>
        ) : null}

        {section === "integrations" ? (
          <EdgePermissionGate permission="platform:subscriptions:manage_integrations">
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-sm font-medium">Coordination de la facturation</h2>
                {billingCoordQuery.isSuccess ? (
                  <RecordSection title="Demandes" rows={billingCoordRows} />
                ) : null}
                {canIntegrations ? (
                  <div className="rounded-xl border border-border/70 p-4">
                    <Button
                      size="sm"
                      onClick={() => {
                        requestBillingMutation.reset();
                        setRequestBillingOpen(true);
                      }}
                      data-testid="request-billing-open"
                    >
                      Demander la coordination de facturation
                    </Button>
                  </div>
                ) : null}
                {canIntegrations ? (
                  <div className="rounded-xl border border-border/70 p-4">
                    <Button
                      size="sm"
                      onClick={() => {
                        confirmBillingMutation.reset();
                        setConfirmBillingOpen(true);
                      }}
                      data-testid="confirm-billing-open"
                    >
                      Confirmer la coordination de facturation
                    </Button>
                  </div>
                ) : null}
              </div>
              <div className="space-y-3">
                <h2 className="text-sm font-medium">Provisionnement</h2>
                {provisioningListQuery.isSuccess ? (
                  <RecordSection title="Demandes" rows={provisioningRows} />
                ) : null}
                {canIntegrations ? (
                  <div className="rounded-xl border border-border/70 p-4">
                    <Button
                      size="sm"
                      onClick={() => {
                        requestProvisioningMutation.reset();
                        setRequestProvOpen(true);
                      }}
                      data-testid="request-provisioning-open"
                    >
                      Demander le provisionnement
                    </Button>
                  </div>
                ) : null}
                {canIntegrations ? (
                  <div className="rounded-xl border border-border/70 p-4">
                    <Button
                      size="sm"
                      onClick={() => {
                        completeProvisioningMutation.reset();
                        setCompleteProvOpen(true);
                      }}
                      data-testid="complete-provisioning-open"
                    >
                      Terminer le provisionnement
                    </Button>
                  </div>
                ) : null}
                <div className="space-y-2" data-testid="subscription-provisioning-jobs">
                  <h3 className="type-sm font-medium">Tâches de provisionnement durables</h3>
                  <p className="type-xs text-[var(--text-muted)]">
                    GET /provisioning-jobs/by-subscription — file asynchrone (doc 39 W3), pas une prise en charge à 50 k/s.
                  </p>
                  {provisioningJobsQuery.isLoading ? (
                    <p className="type-sm text-[var(--text-muted)]">Chargement des tâches…</p>
                  ) : null}
                  {provisioningJobsQuery.isSuccess &&
                  (provisioningJobsQuery.data?.length ?? 0) === 0 ? (
                    <p className="type-sm text-[var(--text-muted)]">
                      Aucun job pour cette subscription.
                    </p>
                  ) : null}
                  {(provisioningJobsQuery.data ?? []).length > 0 ? (
                    <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)]">
                      {(provisioningJobsQuery.data as Array<Record<string, unknown>>).map(
                        (job, i) => (
                          <li key={String(job.id ?? i)} className="px-3 py-2 type-sm">
                            <span className="font-medium">
                              {String(job.jobType ?? job.type ?? "JOB")}
                            </span>
                            {" · "}
                            {String(job.status ?? "—")}
                          </li>
                        ),
                      )}
                    </ul>
                  ) : null}
                  {canIntegrations ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={processProvisioningJobsMutation.isPending}
                      onClick={() => processProvisioningJobsMutation.mutate()}
                    >
                      {processProvisioningJobsMutation.isPending
                        ? "Traitement…"
                        : "Traiter la file des tâches (limite 10)"}
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </EdgePermissionGate>
        ) : null}

        {section === "changes" ? (
          <EdgePermissionGate permission="platform:subscriptions:change_plan">
            <div className="space-y-[var(--space-4)]">
              <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
                <h2 className="text-sm font-medium">
                  Changer de plan / créer une demande de changement
                </h2>
                <Button
                  size="sm"
                  onClick={() => {
                    createChangeMutation.reset();
                    setChangeOpen(true);
                  }}
                  data-testid="create-change-open"
                >
                  Créer une demande de changement
                </Button>
              </div>
              {changesQuery.isLoading ? (
                <EdgeLoadingState label="Chargement des demandes de changement…" />
              ) : !changeRows.length ? (
                <EdgeEmptyState title="Aucune demande de changement" />
              ) : (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)]">
                  {changeRows.map((ch) => {
                    const changeId = String(ch.id);
                    const chStatus = String(ch.status ?? "");
                    const scheduleAt = scheduleAtByChange[changeId] ?? "";
                    const pendingApprove =
                      chStatus === "PENDING_APPROVAL" || chStatus === "DRAFT";
                    const canExecute =
                      chStatus === "APPROVED" ||
                      chStatus === "PENDING_EXECUTION" ||
                      chStatus === "SCHEDULED" ||
                      chStatus === "NOT_REQUIRED";
                    return (
                      <li
                        key={changeId}
                        className="space-y-[var(--space-2)] p-[var(--space-4)] text-sm"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">
                            {String(ch.changeType ?? changeId)}
                          </span>
                          {ch.status ? (
                            <Badge tone="default">{chStatus}</Badge>
                          ) : null}
                          {canApprove && pendingApprove ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={approveChangeMutation.isPending}
                                onClick={() =>
                                  approveChangeMutation.mutate(changeId)
                                }
                              >
                                Approuver
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={rejectChangeMutation.isPending}
                                onClick={() =>
                                  rejectChangeMutation.mutate(changeId)
                                }
                              >
                                Rejeter
                              </Button>
                            </>
                          ) : null}
                          {canChangePlan && canExecute ? (
                            executeChangeConfirmId === changeId ? null : (
                              <Button
                                size="sm"
                                disabled={executeChangeMutation.isPending}
                                onClick={() =>
                                  setExecuteChangeConfirmId(changeId)
                                }
                              >
                                Exécuter…
                              </Button>
                            )
                          ) : null}
                        </div>
                        {canChangePlan &&
                        (pendingApprove ||
                          chStatus === "APPROVED" ||
                          chStatus === "PENDING_EXECUTION") ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="datetime-local"
                              className={`${fieldControlClass} max-w-xs`}
                              value={scheduleAt}
                              onChange={(e) =>
                                setScheduleAtByChange((prev) => ({
                                  ...prev,
                                  [changeId]: e.target.value,
                                }))
                              }
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={
                                scheduleChangeMutation.isPending ||
                                !scheduleAt.trim()
                              }
                              onClick={() => {
                                const iso = new Date(scheduleAt).toISOString();
                                scheduleChangeMutation.mutate({
                                  changeId,
                                  executeAt: iso,
                                });
                              }}
                            >
                              Planifier
                            </Button>
                          </div>
                        ) : null}
                        {executeChangeConfirmId === changeId ? (
                          <ConfirmPanel
                            title="Exécuter le changement"
                            description="Recalcule les droits et conserve l’association actuelle au locataire."
                            onBack={() => {
                              setExecuteChangeConfirmId(null);
                              executeChangeMutation.reset();
                            }}
                          >
                            {executeChangeMutation.isError ? (
                              <ActionError
                                error={executeChangeMutation.error}
                                fallback="L’exécution du changement a échoué"
                              />
                            ) : null}
                            <Button
                              size="sm"
                              disabled={executeChangeMutation.isPending}
                              onClick={() =>
                                executeChangeMutation.mutate(changeId)
                              }
                            >
                              Confirmer l’exécution
                            </Button>
                          </ConfirmPanel>
                        ) : null}
                        {approveChangeMutation.isError &&
                        approveChangeMutation.variables === changeId ? (
                          <ActionError
                            error={approveChangeMutation.error}
                            fallback="L’approbation a échoué"
                          />
                        ) : null}
                        {rejectChangeMutation.isError &&
                        rejectChangeMutation.variables === changeId ? (
                          <ActionError
                            error={rejectChangeMutation.error}
                            fallback="Le rejet a échoué"
                          />
                        ) : null}
                        {scheduleChangeMutation.isError &&
                        scheduleChangeMutation.variables?.changeId ===
                          changeId ? (
                          <ActionError
                            error={scheduleChangeMutation.error}
                            fallback="La planification a échoué"
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
              {lastChangeExec ? (
                <p className="font-mono text-xs text-[var(--text-secondary)]">
                  {String(lastChangeExec.note ?? "Changement exécuté")} · locataire={" "}
                  {String(lastChangeExec.productTenantRetained ?? "—")}
                </p>
              ) : null}
            </div>
          </EdgePermissionGate>
        ) : null}

        {section === "timeline" ? (
          historyQuery.isLoading ? (
            <EdgeLoadingState label="Chargement de la chronologie…" />
          ) : (
            <ul className="space-y-2 text-sm">
              {(
                (historyQuery.data as { timeline?: Record<string, unknown>[] })
                  ?.timeline ??
                data.timeline ??
                []
              ).map((ev, idx) => (
                <li
                  key={String(ev.id ?? idx)}
                  className="rounded-lg border border-border/60 p-3"
                >
                  <span className="font-medium">
                    {String(ev.eventType ?? ev.type ?? "Événement")}
                  </span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {String(ev.createdAt ?? "")}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : null}

        {/* Modal forms live outside the section conditionals so submission
            states survive section changes (cf. administrators studio). */}
        <EdgePermissionGate permission="platform:subscriptions:read_associations">
          {canManageAssociations ? (
            <EdgeFormModal
              open={bindOpen}
              onOpenChange={setBindOpen}
              title="Lier / remplacer"
              onSubmit={() => {
                if (!bindTenantRef.trim()) return;
                bindAssociationMutation.mutate();
              }}
              submitting={bindAssociationMutation.isPending}
              submitLabel="Lier / remplacer"
              testId="bind-association-form"
            >
              <ListOrUuidField
                value={bindTenantRef}
                onChange={setBindTenantRef}
                options={tenantPickOptions}
                placeholder="Sélectionner un locataire de verticale"
                fallbackPlaceholder="UUID du locataire de verticale ou edge:UUID"
                required
              />
            </EdgeFormModal>
          ) : null}
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:subscriptions:manage_integrations">
          <EdgeFormModal
            open={requestBillingOpen}
            onOpenChange={setRequestBillingOpen}
            title="Demander la coordination de facturation"
            onSubmit={() => requestBillingMutation.mutate()}
            submitting={requestBillingMutation.isPending}
            submitLabel="Demander la coordination de facturation"
            testId="request-billing-form"
          >
            <input
              className={fieldControlClass}
              placeholder="Réf. du compte de facturation (facultatif)"
              value={billingAccountRef}
              onChange={(e) => setBillingAccountRef(e.target.value)}
            />
          </EdgeFormModal>
          <EdgeFormModal
            open={confirmBillingOpen}
            onOpenChange={setConfirmBillingOpen}
            title="Confirmer la coordination de facturation"
            onSubmit={() => confirmBillingMutation.mutate()}
            submitting={confirmBillingMutation.isPending}
            submitLabel="Confirmer la coordination de facturation"
            testId="confirm-billing-form"
          >
            <ListOrUuidField
              value={coordinationId}
              onChange={setCoordinationId}
              options={billingCoordinationIdOptions}
              placeholder="Sélectionner un ID de coordination"
              fallbackPlaceholder="ID de coordination"
              required
            />
          </EdgeFormModal>
          <EdgeFormModal
            open={requestProvOpen}
            onOpenChange={setRequestProvOpen}
            title="Demander le provisionnement"
            onSubmit={() => requestProvisioningMutation.mutate()}
            submitting={requestProvisioningMutation.isPending}
            submitLabel="Demander le provisionnement"
            testId="request-provisioning-form"
          />
          <EdgeFormModal
            open={completeProvOpen}
            onOpenChange={setCompleteProvOpen}
            title="Terminer le provisionnement"
            onSubmit={() => completeProvisioningMutation.mutate()}
            submitting={completeProvisioningMutation.isPending}
            submitLabel="Terminer le provisionnement"
            testId="complete-provisioning-form"
          >
            <ListOrUuidField
              value={provisioningReqId}
              onChange={setProvisioningReqId}
              options={provisioningIdOptions}
              placeholder="Sélectionner une demande de provisionnement"
              fallbackPlaceholder="ID de la demande de provisionnement"
              required
            />
            <ListOrUuidField
              value={completeTenantRef}
              onChange={setCompleteTenantRef}
              options={tenantPickOptions}
              placeholder="Réf. du locataire (facultatif)"
              fallbackPlaceholder="UUID du locataire ou edge:UUID (facultatif)"
            />
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:subscriptions:change_plan">
          <EdgeFormModal
            open={changeOpen}
            onOpenChange={setChangeOpen}
            title="Changer de plan / créer une demande de changement"
            onSubmit={() => createChangeMutation.mutate()}
            submitting={createChangeMutation.isPending}
            submitLabel="Créer une demande de changement"
            error={
              createChangeMutation.isError
                ? (((createChangeMutation.error ?? undefined) as
                    EdgeApiError | undefined)?.message ??
                    "La création du changement a échoué")
                : null
            }
            testId="create-change-form"
          >
            <Field label="Type de changement" required>
              <Select
                value={changeForm.changeType}
                onChange={(e) =>
                  setChangeForm((s) => ({ ...s, changeType: e.target.value }))
                }
                required
              >
                <option value="PLAN_CHANGE">PLAN_CHANGE</option>
                <option value="ADDON_ADD">ADDON_ADD</option>
                <option value="ADDON_REMOVE">ADDON_REMOVE</option>
                <option value="BILLING_FREQUENCY">BILLING_FREQUENCY</option>
              </Select>
            </Field>
            {changeForm.changeType === "PLAN_CHANGE" ? (
              <Input
                placeholder="Code du plan (ex. SYNTIX_PROFESSIONAL)"
                value={changeForm.planCode}
                onChange={(e) =>
                  setChangeForm((s) => ({
                    ...s,
                    planCode: e.target.value,
                  }))
                }
                required
              />
            ) : null}
            {changeForm.changeType === "ADDON_ADD" ||
            changeForm.changeType === "ADDON_REMOVE" ? (
              <Input
                placeholder="offerRef / code du module complémentaire"
                value={changeForm.offerRef}
                onChange={(e) =>
                  setChangeForm((s) => ({
                    ...s,
                    offerRef: e.target.value,
                  }))
                }
                required
              />
            ) : null}
            <Input
              placeholder="Fréquence de facturation proposée"
              value={changeForm.billingFrequency}
              onChange={(e) =>
                setChangeForm((s) => ({
                  ...s,
                  billingFrequency: e.target.value,
                }))
              }
            />
            <Input
              className="sm:col-span-2"
              placeholder="Motif (facultatif)"
              value={changeForm.reason}
              onChange={(e) =>
                setChangeForm((s) => ({ ...s, reason: e.target.value }))
              }
            />
          </EdgeFormModal>
        </EdgePermissionGate>
      </div>
    </EdgePermissionGate>
  );
}

function GateCard({
  label,
  ok,
  pending,
}: {
  label: string;
  ok: boolean;
  pending?: boolean;
}) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
      <p className="text-xs uppercase tracking-wide text-[var(--text-secondary)]">
        {label}
      </p>
      <p className="mt-2 font-display text-xl">
        {ok ? "Oui" : pending ? "Obligatoire" : "Non"}
      </p>
      <Badge tone={ok ? "default" : "danger"} className="mt-2">
        {ok ? "Réussi" : "Bloqué"}
      </Badge>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-[var(--text-secondary)]">{label}</dt>
      <dd className="font-mono text-xs">{value}</dd>
    </div>
  );
}

function RecordSection({
  title,
  rows,
}: {
  title: string;
  rows: Record<string, unknown>[];
}) {
  if (!rows.length) {
    return (
      <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Rien d’enregistré.</p>
      </div>
    );
  }
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="mt-3 divide-y divide-[var(--border)]">
        {rows.map((row, idx) => (
          <li key={String(row.id ?? idx)} className="py-2 text-sm">
            <span className="font-mono text-xs">
              {String(row.id ?? idx)}
            </span>
            {row.status ? (
              <Badge tone="default" className="ml-2">
                {String(row.status)}
              </Badge>
            ) : null}
            {row.reason ? (
              <span className="ml-2 text-[var(--text-secondary)]">
                {String(row.reason)}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ConfirmPanel({
  title,
  description,
  onBack,
  children,
}: {
  title: string;
  description: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/30 p-[var(--space-4)]">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{description}</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">{children}</div>
      <Button size="sm" variant="ghost" type="button" onClick={onBack}>
        Retour
      </Button>
    </div>
  );
}

function ActionError({
  error,
  fallback,
}: {
  error: unknown;
  fallback: string;
}) {
  return (
    <p className="w-full text-sm text-[var(--danger)]">
      {error instanceof EdgeApiError
        ? error.message
        : (error as { message?: string })?.message ?? fallback}
    </p>
  );
}

function TerminateRow({
  reason,
  onReason,
  pending,
  onTerminate,
  error,
}: {
  reason: string;
  onReason: (v: string) => void;
  pending: boolean;
  onTerminate: () => void;
  error: unknown;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        className={`${fieldControlClass} max-w-xs`}
        placeholder="Motif de la résiliation (facultatif)"
        value={reason}
        onChange={(e) => onReason(e.target.value)}
      />
      <Button
        size="sm"
        variant="danger"
        disabled={pending}
        onClick={onTerminate}
      >
        Résilier
      </Button>
      {error ? <ActionError error={error} fallback="La résiliation a échoué" /> : null}
    </div>
  );
}

function MutationErrors({
  errors,
}: {
  errors: { isError: boolean; error: unknown }[];
}) {
  const first = errors.find((m) => m.isError);
  if (!first) return null;
  return <ActionError error={first.error} fallback="L’action a échoué" />;
}
