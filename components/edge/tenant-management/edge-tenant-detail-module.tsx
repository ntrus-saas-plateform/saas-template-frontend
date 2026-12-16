"use client";

/**
 * P8 — Tenant workspace (360 overview, profile, lifecycle, governance, activity).
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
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
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { unwrapInfraList } from "@/lib/edge/infrastructure";
import { edgeApi } from "@/lib/api/edge";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  ActivityEventRecord,
  ExceptionRecord,
  LegalHoldChangeRequestRecord,
  LifecycleRequestRecord,
  MigrationRequestRecord,
  ReconciliationFindingRecord,
  RecoveryRequestRecord,
  Tenant360Overview,
  TenantHealthSnapshotRecord,
  TenantRiskAssessmentRecord,
} from "@/types/edge-tenant-management";
import {
  DomainStatusBadge,
  ProjectionEmpty,
  SectionProjection,
  formatWhen,
  newIdempotencyKey,
} from "./tenant-management-shared";

type WorkspaceTab =
  | "overview"
  | "profile"
  | "commercial"
  | "lifecycle"
  | "resources"
  | "applications"
  | "configuration"
  | "health"
  | "governance"
  | "risk"
  | "exceptions"
  | "migrations"
  | "recovery"
  | "reconciliation"
  | "activity";

const DETAIL_SECTION_IDS: WorkspaceTab[] = [
  "overview",
  "profile",
  "commercial",
  "lifecycle",
  "resources",
  "applications",
  "configuration",
  "health",
  "governance",
  "risk",
  "exceptions",
  "migrations",
  "recovery",
  "reconciliation",
  "activity",
];

const DETAIL_STUDIO_GROUPS: { title: string; itemIds: WorkspaceTab[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["overview", "profile", "commercial"] },
  {
    title: "Exécution",
    itemIds: ["lifecycle", "resources", "applications", "configuration"],
  },
  { title: "Santé et risque", itemIds: ["health", "governance", "risk"] },
  {
    title: "Gouvernance",
    itemIds: ["exceptions", "migrations", "recovery", "reconciliation"],
  },
  { title: "Activité", itemIds: ["activity"] },
];

export function EdgeTenantDetailModule({ tenantId }: { tenantId: string }) {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace du locataire…" />}>
      <EdgeTenantDetailStudio tenantId={tenantId} />
    </Suspense>
  );
}

function EdgeTenantDetailStudio({ tenantId }: { tenantId: string }) {
  const { permissions } = useEdgePlatform();
  const qc = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<WorkspaceTab>(
    "overview",
    DETAIL_SECTION_IDS,
  );

  const canRead = hasEdgePermission(permissions, "platform:tenant_management:read");
  const canUpdate = hasEdgePermission(
    permissions,
    "platform:tenant_management:update_metadata",
  );
  const canLifecycle = hasEdgePermission(
    permissions,
    "platform:tenant_management:lifecycle:request",
  );
  const canLegalHoldManage = hasEdgePermission(
    permissions,
    "platform:tenant_management:legal_hold:manage",
  );
  const canLegalHoldApprove = hasEdgePermission(
    permissions,
    "platform:tenant_management:legal_hold:approve",
  );
  const canDeprovisionAuthorize = hasEdgePermission(
    permissions,
    "platform:tenant_management:deprovision:authorize",
  );
  const canTags = hasEdgePermission(
    permissions,
    "platform:tenant_management:manage_tags",
  );
  const canOwner = hasEdgePermission(
    permissions,
    "platform:tenant_management:assign_owner",
  );
  const canAudit = hasEdgePermission(
    permissions,
    "platform:tenant_management:audit:read",
  );
  const canExceptions = hasEdgePermission(
    permissions,
    "platform:tenant_management:exception:request",
  );
  const canExceptionApprove = hasEdgePermission(
    permissions,
    "platform:tenant_management:exception:approve",
  );
  const canMigrations = hasEdgePermission(
    permissions,
    "platform:tenant_management:migration:request",
  );
  const canRecoveries = hasEdgePermission(
    permissions,
    "platform:tenant_management:recovery:request",
  );
  const canReconciliation = hasEdgePermission(
    permissions,
    "platform:tenant_management:reconciliation:execute",
  );
  const canReconRemediate = hasEdgePermission(
    permissions,
    "platform:tenant_management:reconciliation:remediate",
  );

  const overviewQ = useQuery({
    queryKey: ["tm", "360", tenantId],
    queryFn: () => edgeApi.getTenant360(tenantId),
    enabled: canRead && Boolean(tenantId),
  });

  // Provisioning screens link with the product tenant id; every action here
  // works on the registry id, so switch the address to it once it is known.
  const router = useRouter();
  const registryId = overviewQ.data?.data?.registry?.id;
  useEffect(() => {
    if (registryId && registryId !== tenantId) {
      router.replace(`/edge/tenants/${encodeURIComponent(registryId)}`);
    }
  }, [registryId, tenantId, router]);

  const activityQ = useQuery({
    queryKey: ["tm", "activity", tenantId],
    queryFn: () => edgeApi.listTenantActivity(tenantId, { limit: 50 }),
    enabled: canAudit && tab === "activity" && Boolean(tenantId),
  });

  const lifecycleListQ = useQuery({
    queryKey: ["tm", "lifecycle", tenantId],
    queryFn: () =>
      edgeApi.listTenantLifecycleRequests({ tenantRegistryId: tenantId, limit: 50 }),
    enabled: canLifecycle && tab === "lifecycle",
  });

  const legalHoldRequestsQ = useQuery({
    queryKey: ["tm", "legal-hold", tenantId],
    queryFn: () =>
      edgeApi.listTenantLegalHoldChangeRequests({
        tenantRegistryId: tenantId,
        limit: 20,
      }),
    enabled:
      (canLegalHoldManage || canLegalHoldApprove) &&
      tab === "profile" &&
      Boolean(tenantId),
  });

  const exceptionsQ = useQuery({
    queryKey: ["tm", "exceptions", tenantId],
    queryFn: () =>
      edgeApi.listTenantExceptions({ tenantRegistryId: tenantId, limit: 50 }),
    enabled: (canExceptions || canExceptionApprove) && tab === "exceptions",
  });

  const migrationsQ = useQuery({
    queryKey: ["tm", "migrations", tenantId],
    queryFn: () => edgeApi.listTenantMigrations({ tenantRegistryId: tenantId, limit: 50 }),
    enabled: canMigrations && tab === "migrations",
  });

  const recoveriesQ = useQuery({
    queryKey: ["tm", "recoveries", tenantId],
    queryFn: () => edgeApi.listTenantRecoveries({ tenantRegistryId: tenantId, limit: 50 }),
    enabled: canRecoveries && tab === "recovery",
  });

  const findingsQ = useQuery({
    queryKey: ["tm", "findings", tenantId],
    queryFn: () =>
      edgeApi.listTenantReconciliationFindings({
        tenantRegistryId: tenantId,
        limit: 50,
      }),
    enabled: canReconciliation && tab === "reconciliation",
  });

  const healthQ = useQuery({
    queryKey: ["tm", "health-snapshots", tenantId],
    queryFn: () => edgeApi.listTenantHealthSnapshots(tenantId, { limit: 50 }),
    enabled: canRead && tab === "health",
  });

  const riskQ = useQuery({
    queryKey: ["tm", "risk", tenantId],
    queryFn: () => edgeApi.listTenantRiskAssessments(tenantId, { limit: 50 }),
    enabled: canRead && tab === "risk",
  });

  const overview = overviewQ.data?.data as Tenant360Overview | null | undefined;
  const registry = overview?.registry;

  const activity = unwrapInfraList<ActivityEventRecord>(activityQ.data?.data);
  const lifecycleItems = unwrapInfraList<LifecycleRequestRecord>(lifecycleListQ.data?.data);
  const legalHoldRequests = unwrapInfraList<LegalHoldChangeRequestRecord>(
    legalHoldRequestsQ.data?.data,
  );
  const exceptions = unwrapInfraList<ExceptionRecord>(exceptionsQ.data?.data);
  const migrations = unwrapInfraList<MigrationRequestRecord>(migrationsQ.data?.data);
  const recoveries = unwrapInfraList<RecoveryRequestRecord>(recoveriesQ.data?.data);
  const findings = unwrapInfraList<ReconciliationFindingRecord>(findingsQ.data?.data);
  const healthSnapshots = unwrapInfraList<TenantHealthSnapshotRecord>(healthQ.data?.data);
  const riskAssessments = unwrapInfraList<TenantRiskAssessmentRecord>(riskQ.data?.data);

  const [profileForm, setProfileForm] = useState({
    displayName: "",
    region: "",
    segment: "",
    classification: "",
    locale: "",
    timezone: "",
    deploymentProfile: "",
    supportClassification: "",
  });

  const [policiesForm, setPoliciesForm] = useState({
    legalHold: false,
    deletionProtection: true,
    dataResidencyRef: "",
    retentionPolicyRef: "",
    securityPolicyRef: "",
  });
  const [legalHoldConfirm, setLegalHoldConfirm] = useState(false);
  const [legalHoldJustification, setLegalHoldJustification] = useState("");
  const [deprovForm, setDeprovForm] = useState({
    authorized: false,
    confirmed: false,
    liftDeletionProtection: false,
    justification: "",
  });

  const [lifecycleForm, setLifecycleForm] = useState({
    requestType: "SUSPEND",
    justification: "",
    riskAssessment: "",
  });

  const [noteForm, setNoteForm] = useState({ body: "" });
  const [tagForm, setTagForm] = useState({ tagKey: "", tagValue: "" });
  const [ownerForm, setOwnerForm] = useState({
    internalOwnerId: "",
    operationalTeam: "",
  });

  const [exceptionForm, setExceptionForm] = useState({
    exceptionType: "OPERATIONAL",
    description: "",
    businessJustification: "",
    startsAt: "",
    expiresAt: "",
  });

  const [migrationForm, setMigrationForm] = useState({
    migrationType: "REGION",
    justification: "",
  });

  const [recoveryForm, setRecoveryForm] = useState({
    recoveryType: "FULL_TENANT",
    justification: "",
    priority: "MEDIUM",
  });

  const [healthForm, setHealthForm] = useState({
    overallStatus: "UNKNOWN",
    sourceSystem: "edge-console",
    observedAt: new Date().toISOString().slice(0, 16),
    staleAfter: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
  });

  const [profileOpen, setProfileOpen] = useState(false);
  const [policiesOpen, setPoliciesOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [lifecycleOpen, setLifecycleOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [tagOpen, setTagOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [exceptionOpen, setExceptionOpen] = useState(false);
  const [migrationOpen, setMigrationOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);

  useEffect(() => {
    if (registry) {
      setProfileForm({
        displayName: registry.displayName,
        region: registry.region ?? "",
        segment: registry.segment ?? "",
        classification: registry.classification,
        locale: registry.locale ?? "",
        timezone: registry.timezone ?? "",
        deploymentProfile: registry.deploymentProfile ?? "",
        supportClassification: registry.supportClassification ?? "",
      });
      setPoliciesForm({
        legalHold: registry.legalHold,
        deletionProtection: registry.deletionProtection,
        dataResidencyRef: registry.dataResidencyRef ?? "",
        retentionPolicyRef: registry.retentionPolicyRef ?? "",
        securityPolicyRef: registry.securityPolicyRef ?? "",
      });
      setOwnerForm({
        internalOwnerId: registry.internalOwnerId ?? "",
        operationalTeam: registry.operationalTeam ?? "",
      });
    }
  }, [registry]);

  const invalidate360 = () =>
    void qc.invalidateQueries({ queryKey: ["tm", "360", tenantId] });

  const updateMetadata = useMutation({
    mutationFn: () => {
      if (!registry) throw new Error("Registre manquant");
      return edgeApi.updateTenantMetadata(tenantId, {
        expectedVersion: registry.version,
        displayName: profileForm.displayName,
        classification: profileForm.classification || undefined,
        segment: profileForm.segment || null,
        region: profileForm.region || null,
        locale: profileForm.locale || null,
        timezone: profileForm.timezone || null,
        supportClassification: profileForm.supportClassification || null,
        deploymentProfile: profileForm.deploymentProfile || null,
      });
    },
    onSuccess: () => {
      setProfileOpen(false);
      invalidate360();
    },
  });

  const approveLegalHoldLift = useMutation({
    mutationFn: (requestId: string) =>
      edgeApi.approveTenantLegalHoldChangeRequest(requestId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tm", "legal-hold", tenantId] });
      invalidate360();
    },
  });

  const rejectLegalHoldLift = useMutation({
    mutationFn: (requestId: string) =>
      edgeApi.rejectTenantLegalHoldChangeRequest(requestId, {
        reason: "Rejeté depuis la console du locataire",
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tm", "legal-hold", tenantId] });
      invalidate360();
    },
  });

  const updatePolicies = useMutation({
    mutationFn: async () => {
      if (!registry) throw new Error("Registre manquant");
      const legalHoldChanged = policiesForm.legalHold !== registry.legalHold;
      let expectedVersion = registry.version;
      if (legalHoldChanged) {
        if (legalHoldJustification.trim().length < 8) {
          throw new Error("Justification de la conservation légale obligatoire (8 caractères minimum)");
        }
        if (registry.legalHold && !policiesForm.legalHold) {
          await edgeApi.requestTenantLegalHoldChange(tenantId, {
            action: "LIFT",
            justification: legalHoldJustification.trim(),
            idempotencyKey: newIdempotencyKey(),
          });
          setPoliciesForm((f) => ({ ...f, legalHold: true }));
        } else if (!registry.legalHold && policiesForm.legalHold) {
          await edgeApi.requestTenantLegalHoldChange(tenantId, {
            action: "RAISE",
            justification: legalHoldJustification.trim(),
            idempotencyKey: newIdempotencyKey(),
          });
          setPoliciesForm((f) => ({ ...f, legalHold: false }));
        }
      }
      return edgeApi.updateTenantPolicies(tenantId, {
        expectedVersion,
        deletionProtection: policiesForm.deletionProtection,
        dataResidencyRef: policiesForm.dataResidencyRef || null,
        retentionPolicyRef: policiesForm.retentionPolicyRef || null,
        securityPolicyRef: policiesForm.securityPolicyRef || null,
      });
    },
    onSuccess: () => {
      setLegalHoldConfirm(false);
      setLegalHoldJustification("");
      setPoliciesOpen(false);
      void qc.invalidateQueries({ queryKey: ["tm", "legal-hold", tenantId] });
      invalidate360();
    },
  });

  const authorizeDeprovision = useMutation({
    mutationFn: async () => {
      if (!registry) throw new Error("Registre manquant");
      if (deprovForm.justification.trim().length < 8) {
        throw new Error("Justification du déprovisionnement obligatoire (8 caractères minimum)");
      }
      return edgeApi.authorizeTenantDeprovision(tenantId, {
        expectedVersion: registry.version,
        authorized: deprovForm.authorized,
        confirmed: deprovForm.confirmed,
        liftDeletionProtection: deprovForm.liftDeletionProtection,
        justification: deprovForm.justification.trim(),
      });
    },
    onSuccess: () => {
      setDeprovForm({
        authorized: false,
        confirmed: false,
        liftDeletionProtection: false,
        justification: "",
      });
      invalidate360();
    },
  });

  const requestLifecycle = useMutation({
    mutationFn: () =>
      edgeApi.requestTenantLifecycle(tenantId, {
        requestType: lifecycleForm.requestType,
        justification: lifecycleForm.justification,
        idempotencyKey: newIdempotencyKey(),
        riskAssessment: lifecycleForm.riskAssessment || undefined,
      }),
    onSuccess: () => {
      setLifecycleForm((f) => ({ ...f, justification: "", riskAssessment: "" }));
      setLifecycleOpen(false);
      void qc.invalidateQueries({ queryKey: ["tm"] });
    },
  });

  const requestException = useMutation({
    mutationFn: () =>
      edgeApi.requestTenantException({
        tenantRegistryId: tenantId,
        exceptionType: exceptionForm.exceptionType,
        description: exceptionForm.description.trim(),
        businessJustification: exceptionForm.businessJustification.trim(),
        startsAt: exceptionForm.startsAt,
        expiresAt: exceptionForm.expiresAt,
        idempotencyKey: newIdempotencyKey(),
      }),
    onSuccess: () => {
      setExceptionForm((f) => ({
        ...f,
        description: "",
        businessJustification: "",
      }));
      setExceptionOpen(false);
      void qc.invalidateQueries({ queryKey: ["tm"] });
    },
  });

  const revokeException = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      edgeApi.revokeTenantException(id, { revokeReason: reason }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["tm"] }),
  });

  const requestMigration = useMutation({
    mutationFn: () =>
      edgeApi.requestTenantMigration({
        tenantRegistryId: tenantId,
        migrationType: migrationForm.migrationType,
        justification: migrationForm.justification.trim(),
        idempotencyKey: newIdempotencyKey(),
      }),
    onSuccess: () => {
      setMigrationForm((f) => ({ ...f, justification: "" }));
      setMigrationOpen(false);
      void qc.invalidateQueries({ queryKey: ["tm"] });
    },
  });

  const requestRecovery = useMutation({
    mutationFn: () =>
      edgeApi.requestTenantRecovery({
        tenantRegistryId: tenantId,
        recoveryType: recoveryForm.recoveryType,
        justification: recoveryForm.justification.trim(),
        priority: recoveryForm.priority,
        idempotencyKey: newIdempotencyKey(),
      }),
    onSuccess: () => {
      setRecoveryForm((f) => ({ ...f, justification: "" }));
      setRecoveryOpen(false);
      void qc.invalidateQueries({ queryKey: ["tm"] });
    },
  });

  const recordHealth = useMutation({
    mutationFn: () =>
      edgeApi.recordTenantHealthSnapshot(tenantId, {
        overallStatus: healthForm.overallStatus,
        sourceSystem: healthForm.sourceSystem.trim(),
        observedAt: new Date(healthForm.observedAt).toISOString(),
        staleAfter: new Date(healthForm.staleAfter).toISOString(),
      }),
    onSuccess: () => {
      setHealthOpen(false);
      void qc.invalidateQueries({ queryKey: ["tm", "health-snapshots", tenantId] });
    },
  });

  const evaluateRisk = useMutation({
    mutationFn: () => edgeApi.evaluateTenantRisk(tenantId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tm", "risk", tenantId] });
      invalidate360();
    },
  });

  const acknowledgeFinding = useMutation({
    mutationFn: (id: string) => edgeApi.acknowledgeTenantFinding(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["tm", "findings", tenantId] }),
  });

  const addNote = useMutation({
    mutationFn: () =>
      edgeApi.addTenantNote(tenantId, { body: noteForm.body, noteType: "GENERAL" }),
    onSuccess: () => {
      setNoteForm({ body: "" });
      setNoteOpen(false);
      invalidate360();
    },
  });

  const addTag = useMutation({
    mutationFn: () => edgeApi.addTenantTag(tenantId, tagForm),
    onSuccess: () => {
      setTagForm({ tagKey: "", tagValue: "" });
      setTagOpen(false);
      invalidate360();
    },
  });

  const removeTag = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      edgeApi.removeTenantTag(tenantId, key, value),
    onSuccess: invalidate360,
  });

  const assignOwner = useMutation({
    mutationFn: () => {
      if (!registry) throw new Error("Registre manquant");
      return edgeApi.assignTenantOwner(tenantId, {
        expectedVersion: registry.version,
        internalOwnerId: ownerForm.internalOwnerId || null,
        operationalTeam: ownerForm.operationalTeam || null,
      });
    },
    onSuccess: () => {
      setOwnerOpen(false);
      invalidate360();
    },
  });

  const workspaceTabs = useMemo(
    () =>
      [
        { id: "overview" as const, label: "Vue d’ensemble", show: canRead },
        { id: "profile" as const, label: "Profil", show: canUpdate },
        { id: "commercial" as const, label: "Commercial", show: canRead },
        { id: "lifecycle" as const, label: "Cycle de vie", show: canLifecycle },
        { id: "resources" as const, label: "Ressources", show: canRead },
        { id: "applications" as const, label: "Candidatures", show: canRead },
        { id: "configuration" as const, label: "Configuration", show: canRead },
        { id: "health" as const, label: "Santé", show: canRead },
        { id: "governance" as const, label: "Gouvernance", show: canRead },
        { id: "risk" as const, label: "Risque", show: canRead },
        {
          id: "exceptions" as const,
          label: "Exceptions",
          show: canExceptions || canExceptionApprove,
        },
        { id: "migrations" as const, label: "Migrations", show: canMigrations },
        { id: "recovery" as const, label: "Reprise", show: canRecoveries },
        {
          id: "reconciliation" as const,
          label: "Rapprochement",
          show: canReconciliation,
        },
        { id: "activity" as const, label: "Activité", show: canAudit },
      ].filter((t) => t.show),
    [
      canRead,
      canUpdate,
      canLifecycle,
      canExceptions,
      canExceptionApprove,
      canMigrations,
      canRecoveries,
      canReconciliation,
      canAudit,
    ],
  );

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    const visibleIds = new Set(workspaceTabs.map((t) => t.id));
    return DETAIL_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => visibleIds.has(id))
        .map((id) => {
          const t = workspaceTabs.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [workspaceTabs]);

  const activeTab = workspaceTabs.some((t) => t.id === tab)
    ? tab
    : (workspaceTabs[0]?.id ?? "overview");

  if (!canRead) {
    return <EdgeForbiddenState />;
  }

  if (overviewQ.isLoading) {
    return <EdgeLoadingState label="Chargement de la vue 360 du locataire…" />;
  }

  if (overviewQ.isError) {
    return <EdgeErrorState description={(overviewQ.error as Error).message} />;
  }

  if (!overview || !registry) {
    return (
      <EdgeEmptyState
        title="Locataire introuvable"
        description="Revenez à la gestion des locataires depuis la navigation de la plateforme."
      />
    );
  }

  const healthStatus = overview.health.status;
  const healthFreshness = overview.health.freshness;

  const actionError =
    updateMetadata.error ??
    updatePolicies.error ??
    requestLifecycle.error ??
    requestException.error ??
    revokeException.error ??
    requestMigration.error ??
    requestRecovery.error ??
    recordHealth.error ??
    evaluateRisk.error ??
    acknowledgeFinding.error ??
    addNote.error ??
    addTag.error ??
    removeTag.error ??
    assignOwner.error;

  function renderProjectionItems(
    section: Tenant360Overview["resources"],
    label: string,
  ) {
    const availability = section?.availability ?? "UNKNOWN";
    if (!section || availability === "UNAVAILABLE" || availability === "UNKNOWN") {
      return <ProjectionEmpty label={label} />;
    }
    if (!section.items?.length) {
      return <p className="type-sm text-[var(--text-muted)]">Aucun élément dans la projection.</p>;
    }
    return (
      <ul className="space-y-1 type-sm">
        {section.items.map((item, idx) => (
          <li key={idx} className="rounded border border-[var(--border)] p-2">
            <pre className="type-xs whitespace-pre-wrap">
              {JSON.stringify(item, null, 2)}
            </pre>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <EdgeStudioShell
      title={registry.displayName}
      description={`${registry.tenantCode} · v${registry.version}`}
      groups={studioGroups}
      section={activeTab}
      onSectionChange={(id) => setTab(id as WorkspaceTab)}
      testId="tm-detail-module"
      actions={
        <div className="flex flex-wrap items-center gap-[var(--space-2)]">
          <DomainStatusBadge status={registry.administrativeStatus} />
          <DomainStatusBadge status={registry.technicalStatus} />
          <DomainStatusBadge status={healthStatus} />
          {actionError ? (
            <Alert tone="error" title="Action refusée">
              {(actionError as Error).message}
            </Alert>
          ) : null}
        </div>
      }
    >
      {activeTab === "overview" && (
        <div
          className="grid gap-[var(--space-4)] lg:grid-cols-2"
          data-testid="tm-detail-overview"
        >
          <Card>
            <CardHeader title="Projection technique" />
            <CardBody className="space-y-[var(--space-2)] type-sm">
              <p>
                Statut :{" "}
                <DomainStatusBadge status={overview.technical.technicalStatus} />
              </p>
              <p>
                Fraîcheur :{" "}
                <DomainStatusBadge status={overview.technical.freshness} />
              </p>
              <p>Observé le : {formatWhen(overview.technical.observedAt)}</p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Résumé de santé" />
            <CardBody className="space-y-[var(--space-2)] type-sm">
              <p data-testid="tm-detail-health">
                Statut :{" "}
                <DomainStatusBadge status={healthStatus} />
              </p>
              <p data-testid="tm-health-freshness">
                Fraîcheur :{" "}
                <DomainStatusBadge status={healthFreshness} />
              </p>
              <p>Observé le : {formatWhen(overview.health.observedAt)}</p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Lien commercial" />
            <CardBody className="space-y-[var(--space-2)] type-sm">
              <p>
                Disponibilité :{" "}
                <DomainStatusBadge status={overview.commercial.availability} />
              </p>
              <p>Compte : {overview.commercial.accountId ?? "—"}</p>
              <p>
                Abonnement :{" "}
                {overview.commercial.subscriptionId ? (
                  <Link
                    href={`/edge/subscriptions/${encodeURIComponent(overview.commercial.subscriptionId)}`}
                    className="text-[var(--primary)] hover:underline"
                  >
                    {overview.commercial.subscriptionId}
                  </Link>
                ) : (
                  "—"
                )}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Signaux de gouvernance" />
            <CardBody className="grid grid-cols-3 gap-[var(--space-2)] type-sm">
              <GovernanceStat label="Exceptions" value={overview.openExceptions} />
              <GovernanceStat
                label="Cycle de vie"
                value={overview.pendingLifecycleRequests}
              />
              <GovernanceStat label="Constats" value={overview.openFindings} />
            </CardBody>
          </Card>
          {overview.timeline?.length ? (
            <Card className="lg:col-span-2">
              <CardHeader title="Chronologie" />
              <CardBody>
                <ul className="space-y-2 type-sm">
                  {overview.timeline.map((ev) => (
                    <li key={ev.id}>
                      {formatWhen(ev.occurredAt)} — {ev.label}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : (
            <Card className="lg:col-span-2">
              <CardBody>
                <ProjectionEmpty label="Chronologie" />
              </CardBody>
            </Card>
          )}
        </div>
      )}

      {activeTab === "commercial" && (
        <Card data-testid="tm-detail-commercial">
          <CardBody className="space-y-[var(--space-2)] type-sm">
            <p>
              Disponibilité :{" "}
              <DomainStatusBadge status={overview.commercial.availability} />
            </p>
            <p>Verticale : {overview.commercial.productId}</p>
            <p>Compte : {overview.commercial.accountId ?? "—"}</p>
            <p>
              Abonnement :{" "}
              {overview.commercial.subscriptionId ? (
                <Link
                  href={`/edge/subscriptions/${encodeURIComponent(overview.commercial.subscriptionId)}`}
                  className="text-[var(--primary)] hover:underline"
                >
                  {overview.commercial.subscriptionId}
                </Link>
              ) : (
                "—"
              )}
            </p>
            <p>Synchronisé : {formatWhen(overview.commercial.syncedAt)}</p>
            <p className="type-xs text-[var(--text-muted)]">
              Source : {overview.commercial.source}
            </p>
          </CardBody>
        </Card>
      )}

      {activeTab === "profile" && (
        <EdgePermissionGate permission="platform:tenant_management:update_metadata">
          <Card>
            <CardHeader title="Métadonnées" />
            <CardBody>
              <Button
                size="sm"
                onClick={() => setProfileOpen(true)}
                data-testid="tm-profile-open"
              >
                Modifier les métadonnées
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Politiques" />
            <CardBody>
              <Button
                size="sm"
                onClick={() => setPoliciesOpen(true)}
                data-testid="tm-policies-open"
              >
                Modifier les politiques
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Notes" />
            <CardBody>
              <Button
                size="sm"
                onClick={() => setNoteOpen(true)}
                data-testid="tm-note-open"
              >
                Ajouter une note
              </Button>
              {overview.notes.length > 0 ? (
                <ul className="mt-[var(--space-4)] space-y-[var(--space-2)] type-sm">
                  {overview.notes.map((n) => (
                    <li key={n.id} className="border-t border-[var(--border)] pt-2">
                      <p>{n.body}</p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {formatWhen(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardBody>
          </Card>
        </EdgePermissionGate>
      )}

      {activeTab === "lifecycle" && (
        <EdgePermissionGate permission="platform:tenant_management:lifecycle:request">
          <Card>
            <CardHeader title="Demander une action de cycle de vie" />
            <CardBody>
              <Button
                size="sm"
                onClick={() => setLifecycleOpen(true)}
                data-testid="tm-lifecycle-open"
              >
                Demander une action de cycle de vie
              </Button>
            </CardBody>
          </Card>
          {lifecycleListQ.isLoading ? (
            <EdgeLoadingState label="Chargement des demandes de cycle de vie…" />
          ) : lifecycleItems.items.length === 0 ? (
            <EdgeEmptyState title="Aucune demande de cycle de vie pour le locataire" />
          ) : (
            <ul className="space-y-2 type-sm" data-testid="tm-lifecycle-list">
              {lifecycleItems.items.map((r) => {
                const delegation =
                  typeof r.result?.delegation === "string" ? r.result.delegation : null;
                const workflowId = r.p7WorkflowId;
                return (
                  <li key={r.id} className="rounded border border-[var(--border)] p-2">
                    {r.requestType}{" "}
                    <DomainStatusBadge status={r.status} />
                    {delegation ? (
                      <>
                        {" "}
                        · <Badge tone="default">{delegation}</Badge>
                      </>
                    ) : null}
                    {workflowId ? (
                      <span className="type-xs text-[var(--text-muted)]">
                        {" "}
                        · workflow P7 {workflowId.slice(0, 8)}…
                      </span>
                    ) : null}
                    <span className="type-xs text-[var(--text-muted)]">
                      {" "}
                      · {formatWhen(r.createdAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </EdgePermissionGate>
      )}

      {activeTab === "resources" && (
        <SectionProjection
          title="Ressources"
          availability={overview.resources?.availability}
          testId="tm-detail-resources"
        >
          {renderProjectionItems(overview.resources, "Ressources")}
        </SectionProjection>
      )}

      {activeTab === "applications" && (
        <SectionProjection
          title="Candidatures"
          availability={overview.applications?.availability}
          testId="tm-detail-applications"
        >
          {renderProjectionItems(overview.applications, "Candidatures")}
        </SectionProjection>
      )}

      {activeTab === "configuration" && (
        <SectionProjection
          title="Configuration"
          availability={overview.configuration?.availability}
          testId="tm-detail-configuration"
        >
          {renderProjectionItems(overview.configuration, "Configuration")}
        </SectionProjection>
      )}

      {activeTab === "health" && (
        <div className="flex flex-col gap-[var(--space-4)]">
          <Card>
            <CardHeader title="Signal de santé du registre" />
            <CardBody className="type-sm space-y-1">
              <p>
                Statut : <DomainStatusBadge status={healthStatus} />
              </p>
              <p>Observé : {formatWhen(overview.health.observedAt)}</p>
              {overview.latestHealthSnapshot ? (
                <p>
                  Dernier instantané :{" "}
                  <DomainStatusBadge status={overview.latestHealthSnapshot.overallStatus} />
                </p>
              ) : (
                <ProjectionEmpty label="Dernier instantané de santé dans la vue 360" />
              )}
            </CardBody>
          </Card>
          {canUpdate ? (
            <Card>
              <CardHeader title="Enregistrer un instantané de santé" />
              <CardBody>
                <Button
                  size="sm"
                  onClick={() => setHealthOpen(true)}
                  data-testid="tm-health-record-open"
                >
                  Enregistrer un instantané de santé
                </Button>
              </CardBody>
            </Card>
          ) : null}
          {healthQ.isLoading ? (
            <EdgeLoadingState label="Chargement des instantanés de santé…" />
          ) : healthSnapshots.items.length === 0 ? (
            <EdgeEmptyState title="Aucun instantané de santé" />
          ) : (
            <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)]">
              <table className="w-full type-sm" data-testid="tm-health-snapshots-table">
                <thead className="bg-[var(--surface-muted)] type-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="p-2">Statut</th>
                    <th className="p-2">Source</th>
                    <th className="p-2">Observé</th>
                  </tr>
                </thead>
                <tbody>
                  {healthSnapshots.items.map((s) => (
                    <tr key={s.id} className="border-t border-[var(--border)]">
                      <td className="p-2">
                        <DomainStatusBadge status={s.overallStatus} />
                      </td>
                      <td className="p-2">{s.sourceSystem}</td>
                      <td className="p-2">{formatWhen(s.observedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "governance" && (
        <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
          <Card>
            <CardHeader title="Tags" />
            <CardBody className="space-y-[var(--space-3)]">
              <ul className="flex flex-wrap gap-[var(--space-2)] type-sm">
                {overview.tags.length === 0 ? (
                  <li className="text-[var(--text-muted)]">Aucun tag</li>
                ) : (
                  overview.tags.map((t) => (
                    <li key={t.id}>
                      <Badge tone="default">
                        {t.tagKey}={t.tagValue}
                        {canTags ? (
                          <button
                            type="button"
                            className="ml-1"
                            onClick={() =>
                              removeTag.mutate({
                                key: t.tagKey,
                                value: t.tagValue,
                              })
                            }
                            aria-label={`Retirer le tag ${t.tagKey}`}
                          >
                            ×
                          </button>
                        ) : null}
                      </Badge>
                    </li>
                  ))
                )}
              </ul>
              {canTags ? (
                <Button
                  size="sm"
                  onClick={() => setTagOpen(true)}
                  data-testid="tm-tag-open"
                >
                  Ajouter un tag
                </Button>
              ) : null}
            </CardBody>
          </Card>
          {canOwner ? (
            <Card>
              <CardHeader title="Affectation du responsable" />
              <CardBody>
                <Button
                  size="sm"
                  onClick={() => setOwnerOpen(true)}
                  data-testid="tm-owner-open"
                >
                  Affecter un responsable
                </Button>
              </CardBody>
            </Card>
          ) : null}
          <Card className="lg:col-span-2">
            <CardHeader title="Posture de gouvernance" />
            <CardBody className="flex flex-wrap gap-[var(--space-3)] type-sm">
              <DomainStatusBadge status={registry.governanceStatus} />
              <DomainStatusBadge
                status={registry.riskLevel}
                label={`Risque : ${registry.riskLevel}`}
              />
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === "risk" && (
        <div className="flex flex-col gap-[var(--space-4)]">
          <Card>
            <CardBody className="flex flex-wrap items-center justify-between gap-2 type-sm">
              <p>
                Risque au registre :{" "}
                <DomainStatusBadge status={registry.riskLevel} />
              </p>
              {overview.risk ? (
                <p>
                  Projection du risque 360 : {overview.risk.level} (
                  {overview.risk.availability})
                </p>
              ) : (
                <ProjectionEmpty label="Projection du risque dans la vue 360" />
              )}
              {canUpdate ? (
                <Button
                  type="button"
                  disabled={evaluateRisk.isPending}
                  onClick={() => evaluateRisk.mutate()}
                  data-testid="tm-evaluate-risk"
                >
                  Évaluer le risque
                </Button>
              ) : null}
            </CardBody>
          </Card>
          {riskQ.isLoading ? (
            <EdgeLoadingState label="Chargement des évaluations de risque…" />
          ) : riskAssessments.items.length === 0 ? (
            <EdgeEmptyState title="Aucune évaluation de risque" />
          ) : (
            <ul className="space-y-2 type-sm" data-testid="tm-risk-list">
              {riskAssessments.items.map((ra) => (
                <li key={ra.id} className="rounded border border-[var(--border)] p-2">
                  <DomainStatusBadge status={ra.riskLevel} /> · règle{" "}
                  {ra.ruleVersion} · {formatWhen(ra.evaluatedAt)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === "exceptions" && (
        <EdgePermissionGate permission="platform:tenant_management:exception:request">
          <Card>
            <CardHeader title="Demander une exception" />
            <CardBody>
              <Button
                size="sm"
                onClick={() => setExceptionOpen(true)}
                data-testid="tm-detail-exception-open"
              >
                Demander une exception
              </Button>
            </CardBody>
          </Card>
          {exceptions.items.map((ex) => (
            <Card key={ex.id}>
              <CardBody className="flex justify-between gap-2 type-sm">
                <span>
                  {ex.exceptionType}{" "}
                  <DomainStatusBadge status={ex.status} />
                </span>
                {canExceptionApprove && ex.status === "ACTIVE" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const reason = window.prompt("Motif de la révocation");
                      if (reason?.trim()) {
                        revokeException.mutate({ id: ex.id, reason: reason.trim() });
                      }
                    }}
                  >
                    Révoquer
                  </Button>
                ) : null}
              </CardBody>
            </Card>
          ))}
        </EdgePermissionGate>
      )}

      {activeTab === "migrations" && (
        <EdgePermissionGate permission="platform:tenant_management:migration:request">
          <Card>
            <CardHeader title="Demander une migration" />
            <CardBody>
              <Button
                size="sm"
                onClick={() => setMigrationOpen(true)}
                data-testid="tm-detail-migration-open"
              >
                Demander une migration
              </Button>
            </CardBody>
          </Card>
          {migrations.items.map((m) => (
            <Card key={m.id}>
              <CardBody className="type-sm">
                {m.migrationType}{" "}
                <DomainStatusBadge status={m.status} />
              </CardBody>
            </Card>
          ))}
        </EdgePermissionGate>
      )}

      {activeTab === "recovery" && (
        <EdgePermissionGate permission="platform:tenant_management:recovery:request">
          <Card>
            <CardHeader title="Demander une reprise" />
            <CardBody>
              <Button
                size="sm"
                onClick={() => setRecoveryOpen(true)}
                data-testid="tm-detail-recovery-open"
              >
                Demander une reprise
              </Button>
            </CardBody>
          </Card>
          {recoveries.items.map((r) => (
            <Card key={r.id}>
              <CardBody className="type-sm">
                {r.recoveryType}{" "}
                <DomainStatusBadge status={r.status} />
              </CardBody>
            </Card>
          ))}
        </EdgePermissionGate>
      )}

      {activeTab === "reconciliation" && (
        <EdgePermissionGate permission="platform:tenant_management:reconciliation:execute">
          {findingsQ.isLoading ? (
            <EdgeLoadingState label="Chargement des constats…" />
          ) : findings.items.length === 0 ? (
            <EdgeEmptyState title="Aucun constat de rapprochement pour le locataire" />
          ) : (
            <div
              className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)]"
              data-testid="tm-detail-findings-table"
            >
              <table className="w-full type-sm">
                <thead className="bg-[var(--surface-muted)] type-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="p-2">Type</th>
                    <th className="p-2">Gravité</th>
                    <th className="p-2">Statut</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {findings.items.map((f) => (
                    <tr key={f.id} className="border-t border-[var(--border)]">
                      <td className="p-2">{f.findingType}</td>
                      <td className="p-2">{f.severity}</td>
                      <td className="p-2">{f.status}</td>
                      <td className="p-2">
                        {canReconRemediate && f.status === "OPEN" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => acknowledgeFinding.mutate(f.id)}
                          >
                            Prendre en compte
                          </Button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </EdgePermissionGate>
      )}

      {activeTab === "activity" && (
        <EdgePermissionGate permission="platform:tenant_management:audit:read">
          {activityQ.isLoading ? (
            <EdgeLoadingState label="Chargement de l’activité…" />
          ) : activity.items.length === 0 ? (
            <EdgeEmptyState title="Aucun événement d’activité" />
          ) : (
            <MotionTable activity={activity.items} />
          )}
        </EdgePermissionGate>
      )}

      {/* Modal forms live outside the section conditionals so they survive
          section changes — same permission gates as the original inline forms. */}
      <EdgePermissionGate permission="platform:tenant_management:update_metadata">
        <EdgeFormModal
          open={profileOpen}
          onOpenChange={setProfileOpen}
          title="Métadonnées"
          onSubmit={() => updateMetadata.mutate()}
          submitting={updateMetadata.isPending}
          submitLabel="Enregistrer les métadonnées"
          testId="tm-profile-form"
          validateStep={(index) =>
            index === 0
              ? profileForm.displayName.trim()
                ? true
                : "Le nom affiché est obligatoire."
              : true
          }
          steps={[
            {
              id: "identity",
              label: "Identité",
              content: (
                <>
                  <input
                    className={fieldControlClass}
                    value={profileForm.displayName}
                    onChange={(e) =>
                      setProfileForm((f) => ({
                        ...f,
                        displayName: e.target.value,
                      }))
                    }
                    aria-label="Nom affiché"
                    required
                  />
                  <input
                    className={fieldControlClass}
                    value={profileForm.classification}
                    onChange={(e) =>
                      setProfileForm((f) => ({
                        ...f,
                        classification: e.target.value,
                      }))
                    }
                    aria-label="Classification"
                  />
                  <input
                    className={fieldControlClass}
                    value={profileForm.region}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, region: e.target.value }))
                    }
                    aria-label="Région"
                  />
                  <input
                    className={fieldControlClass}
                    value={profileForm.segment}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, segment: e.target.value }))
                    }
                    aria-label="Segment"
                  />
                </>
              ),
            },
            {
              id: "locale",
              label: "Langue et exécution",
              content: (
                <>
                  <input
                    className={fieldControlClass}
                    value={profileForm.locale}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, locale: e.target.value }))
                    }
                    aria-label="Langue"
                  />
                  <input
                    className={fieldControlClass}
                    value={profileForm.timezone}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, timezone: e.target.value }))
                    }
                    aria-label="Fuseau horaire"
                  />
                  <input
                    className={fieldControlClass}
                    value={profileForm.deploymentProfile}
                    onChange={(e) =>
                      setProfileForm((f) => ({
                        ...f,
                        deploymentProfile: e.target.value,
                      }))
                    }
                    aria-label="Profil de déploiement"
                  />
                  <input
                    className={fieldControlClass}
                    value={profileForm.supportClassification}
                    onChange={(e) =>
                      setProfileForm((f) => ({
                        ...f,
                        supportClassification: e.target.value,
                      }))
                    }
                    aria-label="Classification du support"
                  />
                </>
              ),
            },
          ]}
        />

        <EdgeFormModal
          open={policiesOpen}
          onOpenChange={setPoliciesOpen}
          title="Politiques"
          onSubmit={() => {
            if (
              policiesForm.legalHold &&
              policiesForm.legalHold !== registry?.legalHold &&
              !legalHoldConfirm
            ) {
              return;
            }
            updatePolicies.mutate();
          }}
          submitting={updatePolicies.isPending}
          submitLabel="Enregistrer les politiques"
          testId="tm-policies-form"
          steps={[
            {
              id: "protection",
              label: "Conservation et protection",
              content: (
                <>
                  <label className="flex items-center gap-2 type-sm">
                    <input
                      type="checkbox"
                      checked={policiesForm.legalHold}
                      onChange={(e) => {
                        setPoliciesForm((f) => ({
                          ...f,
                          legalHold: e.target.checked,
                        }));
                        if (!e.target.checked) setLegalHoldConfirm(false);
                      }}
                    />
                    Conservation légale
                  </label>
                  {policiesForm.legalHold !== registry?.legalHold ? (
                    <textarea
                      className={fieldControlClass}
                      placeholder="Justification de la conservation légale (8 caractères minimum, obligatoire)"
                      value={legalHoldJustification}
                      onChange={(e) => setLegalHoldJustification(e.target.value)}
                      aria-label="Justification de la conservation légale"
                      rows={3}
                    />
                  ) : null}
                  {policiesForm.legalHold && !registry?.legalHold ? (
                    <>
                      <label className="flex items-center gap-2 type-sm text-[var(--text-muted)]">
                        <input
                          type="checkbox"
                          checked={legalHoldConfirm}
                          onChange={(e) => setLegalHoldConfirm(e.target.checked)}
                        />
                        Confirmer la demande d’activation de la conservation légale
                      </label>
                      <p className="type-xs text-[var(--text-muted)]">
                        Placer une conservation légale exige un approbateur distinct (double approbation). Soumettez pour créer une demande RAISE en attente.
                      </p>
                    </>
                  ) : null}
                  {registry?.legalHold && !policiesForm.legalHold ? (
                    <p className="type-xs text-[var(--text-muted)]">
                      Lever une conservation légale exige un approbateur distinct (double approbation). Soumettez pour créer une demande LIFT en attente.
                    </p>
                  ) : null}
                  <label className="flex items-center gap-2 type-sm">
                    <input
                      type="checkbox"
                      checked={policiesForm.deletionProtection}
                      onChange={(e) =>
                        setPoliciesForm((f) => ({
                          ...f,
                          deletionProtection: e.target.checked,
                        }))
                      }
                    />
                    Protection contre la suppression
                  </label>
                  {legalHoldRequests.items.length > 0 ? (
                    <ul className="space-y-2 type-sm border-t border-[var(--border)] pt-3">
                      <li className="type-xs uppercase text-[var(--text-muted)]">
                        Demandes de changement de conservation légale
                      </li>
                      {legalHoldRequests.items.map((req) => (
                        <li
                          key={req.id}
                          className="flex flex-wrap items-center gap-2 rounded border border-[var(--border)] p-2"
                        >
                          <span>{req.action}</span>
                          <DomainStatusBadge status={req.status} />
                          <span className="type-xs text-[var(--text-muted)]">
                            {formatWhen(req.createdAt)}
                          </span>
                          {req.status === "PENDING" && canLegalHoldApprove ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={
                                  approveLegalHoldLift.isPending ||
                                  rejectLegalHoldLift.isPending
                                }
                                onClick={() => approveLegalHoldLift.mutate(req.id)}
                              >
                                Approuver
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                  approveLegalHoldLift.isPending ||
                                  rejectLegalHoldLift.isPending
                                }
                                onClick={() => rejectLegalHoldLift.mutate(req.id)}
                              >
                                Rejeter
                              </Button>
                            </>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </>
              ),
            },
            {
              id: "references",
              label: "Déprovisionnement et références",
              content: (
                <>
                  {canDeprovisionAuthorize ? (
                    <div className="space-y-2 border-t border-[var(--border)] pt-3">
                      <p className="type-xs uppercase text-[var(--text-muted)]">
                        Autorisation de déprovisionnement P7
                      </p>
                      <label className="flex items-center gap-2 type-sm">
                        <input
                          type="checkbox"
                          checked={deprovForm.authorized}
                          onChange={(e) =>
                            setDeprovForm((f) => ({
                              ...f,
                              authorized: e.target.checked,
                            }))
                          }
                        />
                        Autorisé
                      </label>
                      <label className="flex items-center gap-2 type-sm">
                        <input
                          type="checkbox"
                          checked={deprovForm.confirmed}
                          onChange={(e) =>
                            setDeprovForm((f) => ({
                              ...f,
                              confirmed: e.target.checked,
                            }))
                          }
                        />
                        Confirmé
                      </label>
                      <label className="flex items-center gap-2 type-sm">
                        <input
                          type="checkbox"
                          checked={deprovForm.liftDeletionProtection}
                          onChange={(e) =>
                            setDeprovForm((f) => ({
                              ...f,
                              liftDeletionProtection: e.target.checked,
                            }))
                          }
                        />
                        Lever aussi la protection contre la suppression
                      </label>
                      <textarea
                        className={fieldControlClass}
                        placeholder="Justification de l’autorisation de déprovisionnement"
                        value={deprovForm.justification}
                        onChange={(e) =>
                          setDeprovForm((f) => ({
                            ...f,
                            justification: e.target.value,
                          }))
                        }
                        aria-label="Justification de l’autorisation de déprovisionnement"
                        rows={2}
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={
                          authorizeDeprovision.isPending ||
                          !deprovForm.authorized ||
                          !deprovForm.confirmed ||
                          deprovForm.justification.trim().length < 8
                        }
                        onClick={() => authorizeDeprovision.mutate()}
                      >
                        Autoriser les indicateurs de déprovisionnement
                      </Button>
                    </div>
                  ) : null}
                  <input
                    className={fieldControlClass}
                    placeholder="dataResidencyRef"
                    value={policiesForm.dataResidencyRef}
                    onChange={(e) =>
                      setPoliciesForm((f) => ({
                        ...f,
                        dataResidencyRef: e.target.value,
                      }))
                    }
                    aria-label="Réf. de résidence des données"
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="retentionPolicyRef"
                    value={policiesForm.retentionPolicyRef}
                    onChange={(e) =>
                      setPoliciesForm((f) => ({
                        ...f,
                        retentionPolicyRef: e.target.value,
                      }))
                    }
                    aria-label="Réf. de la politique de rétention"
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="securityPolicyRef"
                    value={policiesForm.securityPolicyRef}
                    onChange={(e) =>
                      setPoliciesForm((f) => ({
                        ...f,
                        securityPolicyRef: e.target.value,
                      }))
                    }
                    aria-label="Réf. de la politique de sécurité"
                  />
                </>
              ),
            },
          ]}
        />

        <EdgeFormModal
          open={noteOpen}
          onOpenChange={setNoteOpen}
          title="Notes"
          onSubmit={() => {
            if (!noteForm.body.trim()) return;
            addNote.mutate();
          }}
          submitting={addNote.isPending}
          submitLabel="Ajouter une note"
          testId="tm-notes-form"
        >
          <textarea
            className={fieldControlClass}
            rows={3}
            required
            value={noteForm.body}
            onChange={(e) => setNoteForm({ body: e.target.value })}
            aria-label="Texte de la note"
            data-testid="tm-note-input"
          />
        </EdgeFormModal>

        {canTags ? (
          <EdgeFormModal
            open={tagOpen}
            onOpenChange={setTagOpen}
            title="Tags"
            onSubmit={() => {
              if (!tagForm.tagKey.trim() || !tagForm.tagValue.trim()) return;
              addTag.mutate();
            }}
            submitting={addTag.isPending}
            submitLabel="Ajouter un tag"
            testId="tm-tags-form"
          >
            <input
              className={fieldControlClass}
              placeholder="tagKey"
              value={tagForm.tagKey}
              onChange={(e) =>
                setTagForm((f) => ({ ...f, tagKey: e.target.value }))
              }
              aria-label="Clé du tag"
            />
            <input
              className={fieldControlClass}
              placeholder="tagValue"
              value={tagForm.tagValue}
              onChange={(e) =>
                setTagForm((f) => ({ ...f, tagValue: e.target.value }))
              }
              aria-label="Valeur du tag"
            />
          </EdgeFormModal>
        ) : null}

        {canOwner ? (
          <EdgeFormModal
            open={ownerOpen}
            onOpenChange={setOwnerOpen}
            title="Affectation du responsable"
            onSubmit={() => assignOwner.mutate()}
            submitting={assignOwner.isPending}
            submitLabel="Affecter un responsable"
            testId="tm-owner-form"
          >
            <input
              className={fieldControlClass}
              value={ownerForm.internalOwnerId}
              onChange={(e) =>
                setOwnerForm((f) => ({
                  ...f,
                  internalOwnerId: e.target.value,
                }))
              }
              aria-label="ID interne du responsable"
            />
            <input
              className={fieldControlClass}
              value={ownerForm.operationalTeam}
              onChange={(e) =>
                setOwnerForm((f) => ({
                  ...f,
                  operationalTeam: e.target.value,
                }))
              }
              aria-label="Équipe opérationnelle"
            />
          </EdgeFormModal>
        ) : null}
      </EdgePermissionGate>

      {canUpdate ? (
        <EdgeFormModal
          open={healthOpen}
          onOpenChange={setHealthOpen}
          title="Enregistrer un instantané de santé"
          onSubmit={() => recordHealth.mutate()}
          submitting={recordHealth.isPending}
          submitLabel="Enregistrer l’instantané"
          testId="tm-health-record-form"
        >
          <Select
            className={fieldControlClass}
            value={healthForm.overallStatus}
            onChange={(e) =>
              setHealthForm((f) => ({ ...f, overallStatus: e.target.value }))
            }
            aria-label="Statut global"
          >
            <option value="UNKNOWN">UNKNOWN</option>
            <option value="HEALTHY">HEALTHY</option>
            <option value="DEGRADED">DEGRADED</option>
            <option value="CRITICAL">CRITICAL</option>
          </Select>
          <input
            className={fieldControlClass}
            required
            value={healthForm.sourceSystem}
            onChange={(e) =>
              setHealthForm((f) => ({ ...f, sourceSystem: e.target.value }))
            }
            aria-label="Système source"
          />
          <input
            className={fieldControlClass}
            type="datetime-local"
            required
            value={healthForm.observedAt}
            onChange={(e) =>
              setHealthForm((f) => ({ ...f, observedAt: e.target.value }))
            }
            aria-label="Observé le"
          />
          <input
            className={fieldControlClass}
            type="datetime-local"
            required
            value={healthForm.staleAfter}
            onChange={(e) =>
              setHealthForm((f) => ({ ...f, staleAfter: e.target.value }))
            }
            aria-label="Périmé après"
          />
        </EdgeFormModal>
      ) : null}

      <EdgePermissionGate permission="platform:tenant_management:lifecycle:request">
        <EdgeFormModal
          open={lifecycleOpen}
          onOpenChange={setLifecycleOpen}
          title="Demander une action de cycle de vie"
          onSubmit={() => {
            if (!lifecycleForm.justification.trim()) return;
            requestLifecycle.mutate();
          }}
          submitting={requestLifecycle.isPending}
          submitLabel="Soumettre la demande"
          testId="tm-lifecycle-form"
        >
          <Select
            className={fieldControlClass}
            value={lifecycleForm.requestType}
            onChange={(e) =>
              setLifecycleForm((f) => ({ ...f, requestType: e.target.value }))
            }
            aria-label="Type de demande"
          >
            <option value="SUSPEND">SUSPEND</option>
            <option value="RESUME">RESUME</option>
            <option value="TERMINATE">TERMINATE</option>
          </Select>
          <textarea
            className={`${fieldControlClass} md:col-span-2`}
            rows={2}
            required
            placeholder="Justification"
            value={lifecycleForm.justification}
            onChange={(e) =>
              setLifecycleForm((f) => ({
                ...f,
                justification: e.target.value,
              }))
            }
            aria-label="Justification"
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:tenant_management:exception:request">
        <EdgeFormModal
          open={exceptionOpen}
          onOpenChange={setExceptionOpen}
          title="Demander une exception"
          onSubmit={() => requestException.mutate()}
          submitting={requestException.isPending}
          submitLabel="Soumettre l’exception"
          testId="tm-detail-exception-form"
          validateStep={(index) =>
            index === 0
              ? exceptionForm.startsAt && exceptionForm.expiresAt
                ? true
                : "Les dates de début et d’expiration sont obligatoires."
              : true
          }
          steps={[
            {
              id: "window",
              label: "Fenêtre",
              content: (
                <>
                  <Select
                    className={fieldControlClass}
                    value={exceptionForm.exceptionType}
                    onChange={(e) =>
                      setExceptionForm((f) => ({
                        ...f,
                        exceptionType: e.target.value,
                      }))
                    }
                    aria-label="Type d’exception"
                  >
                    <option value="OPERATIONAL">OPERATIONAL</option>
                    <option value="POLICY">POLICY</option>
                  </Select>
                  <input
                    className={fieldControlClass}
                    type="datetime-local"
                    required
                    value={exceptionForm.startsAt}
                    onChange={(e) =>
                      setExceptionForm((f) => ({
                        ...f,
                        startsAt: e.target.value,
                      }))
                    }
                    aria-label="Commence le"
                  />
                  <input
                    className={fieldControlClass}
                    type="datetime-local"
                    required
                    value={exceptionForm.expiresAt}
                    onChange={(e) =>
                      setExceptionForm((f) => ({
                        ...f,
                        expiresAt: e.target.value,
                      }))
                    }
                    aria-label="Expire le"
                  />
                </>
              ),
            },
            {
              id: "justification",
              label: "Justification",
              content: (
                <>
                  <textarea
                    className={`${fieldControlClass} md:col-span-2`}
                    required
                    rows={2}
                    value={exceptionForm.description}
                    onChange={(e) =>
                      setExceptionForm((f) => ({
                        ...f,
                        description: e.target.value,
                      }))
                    }
                    aria-label="Description"
                  />
                  <textarea
                    className={`${fieldControlClass} md:col-span-2`}
                    required
                    rows={2}
                    value={exceptionForm.businessJustification}
                    onChange={(e) =>
                      setExceptionForm((f) => ({
                        ...f,
                        businessJustification: e.target.value,
                      }))
                    }
                    aria-label="Justification métier"
                  />
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:tenant_management:migration:request">
        <EdgeFormModal
          open={migrationOpen}
          onOpenChange={setMigrationOpen}
          title="Demander une migration"
          onSubmit={() => requestMigration.mutate()}
          submitting={requestMigration.isPending}
          submitLabel="Soumettre la migration"
          testId="tm-detail-migration-form"
        >
          <Select
            className={fieldControlClass}
            value={migrationForm.migrationType}
            onChange={(e) =>
              setMigrationForm((f) => ({ ...f, migrationType: e.target.value }))
            }
            aria-label="Type de migration"
          >
            <option value="REGION">REGION</option>
            <option value="DATABASE">DATABASE</option>
          </Select>
          <textarea
            className={fieldControlClass}
            required
            rows={2}
            value={migrationForm.justification}
            onChange={(e) =>
              setMigrationForm((f) => ({ ...f, justification: e.target.value }))
            }
            aria-label="Justification"
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:tenant_management:recovery:request">
        <EdgeFormModal
          open={recoveryOpen}
          onOpenChange={setRecoveryOpen}
          title="Demander une reprise"
          onSubmit={() => requestRecovery.mutate()}
          submitting={requestRecovery.isPending}
          submitLabel="Soumettre la reprise"
          testId="tm-detail-recovery-form"
        >
          <Select
            className={fieldControlClass}
            value={recoveryForm.recoveryType}
            onChange={(e) =>
              setRecoveryForm((f) => ({ ...f, recoveryType: e.target.value }))
            }
            aria-label="Type de reprise"
          >
            <option value="FULL_TENANT">FULL_TENANT</option>
            <option value="DATABASE">DATABASE</option>
          </Select>
          <textarea
            className={fieldControlClass}
            required
            rows={2}
            value={recoveryForm.justification}
            onChange={(e) =>
              setRecoveryForm((f) => ({ ...f, justification: e.target.value }))
            }
            aria-label="Justification"
          />
        </EdgeFormModal>
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}

function GovernanceStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="type-xs text-[var(--text-muted)]">{label}</p>
      <p className="type-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function MotionTable({ activity }: { activity: ActivityEventRecord[] }) {
  return (
    <div
      className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)]"
      data-testid="tm-activity-table"
    >
      <table className="w-full min-w-[640px] type-sm">
        <thead className="bg-[var(--surface-muted)] type-xs uppercase text-[var(--text-muted)]">
          <tr>
            <th className="p-2">Quand</th>
            <th className="p-2">Action</th>
            <th className="p-2">Résultat</th>
            <th className="p-2">Acteur</th>
          </tr>
        </thead>
        <tbody>
          {activity.map((ev) => (
            <tr key={ev.id} className="border-t border-[var(--border)]">
              <td className="p-2">{formatWhen(ev.createdAt)}</td>
              <td className="p-2">{ev.action}</td>
              <td className="p-2">{ev.outcome}</td>
              <td className="p-2">{ev.actorId ?? ev.actorType}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}