"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { fieldControlClass } from "@/components/ui/field-control";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  CapacityFreshnessBadge,
  CapacityMeter,
  PlacementEmpty,
  PlacementError,
  PlacementFilters,
  PlacementForbidden,
  PlacementLoading,
  PlacementPagination,
  PlacementStatusBadge,
  PlacementTableShell,
  formatPlacementDate,
  shortId,
} from "@/components/edge/placement/shared";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { edgeApi } from "@/lib/api/edge";
import {
  CAPACITY_INVENTORY_STATUS_OPTIONS,
  CAPACITY_RESERVATION_STATUS_OPTIONS,
  CAPACITY_RESOURCE_TYPE_OPTIONS,
  ENVIRONMENT_TYPE_OPTIONS,
  PLACEMENT_POLICY_STATUS_OPTIONS,
  PLACEMENT_REQUEST_STATUS_OPTIONS,
  placementApi,
  placementErrMessage,
  redactPlacementMetadata,
  unwrapPlacementList,
} from "@/lib/edge/placement";
import {
  hasAnyEdgePermission,
  hasEdgePermission,
} from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  CapacityInventoryRecord,
  CapacityReservationRecord,
  PlacementHistoryEntry,
  PlacementPolicyRecord,
  PlacementRequestRecord,
} from "@/types/edge-placement";
import type {
  DeploymentProfile,
  ProductControlContract,
  ProductRegistryRecord,
  ProductTechnicalVersion,
} from "@/types/edge-registry";
import { unwrapRegistryList } from "@/lib/edge/registry";

type TabId = "overview" | "requests" | "capacity" | "policies";

const TABS: { id: TabId; label: string; permissions: string[] }[] = [
  {
    id: "overview",
    label: "Vue d’ensemble",
    permissions: [
      "platform:placement:read",
      "platform:capacity:read",
      "platform:placement_policy:read",
    ],
  },
  {
    id: "requests",
    label: "Demandes",
    permissions: ["platform:placement:read"],
  },
  {
    id: "capacity",
    label: "Capacité",
    permissions: ["platform:capacity:read"],
  },
  {
    id: "policies",
    label: "Politiques",
    permissions: ["platform:placement_policy:read"],
  },
];

const LIMIT = 20;

const CAPACITY_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const CAPACITY_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["overview"] },
  { title: "Demandes", itemIds: ["requests"] },
  { title: "Capacité", itemIds: ["capacity", "policies"] },
];

function newIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `idem-${Date.now()}`;
}

export default function PlacementCapacityPage() {
  return (
    <Suspense fallback={<PlacementLoading />}>
      <PlacementCapacityStudio />
    </Suspense>
  );
}

function PlacementCapacityStudio() {
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const queryClient = useQueryClient();

  const canReadAny = useMemo(
    () =>
      TABS.some((t) => hasAnyEdgePermission(permissions, t.permissions)),
    [permissions],
  );

  const [tab, setTab] = useStudioSectionParam<TabId>(
    "overview",
    CAPACITY_SECTION_IDS,
  );
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [capacityOpen, setCapacityOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);

  useEffect(() => {
    const allowed = TABS.find((t) =>
      hasAnyEdgePermission(permissions, t.permissions),
    )?.id;
    if (
      allowed &&
      !hasAnyEdgePermission(
        permissions,
        TABS.find((t) => t.id === tab)?.permissions ?? [],
      )
    ) {
      setTab(allowed);
    }
  }, [permissions, tab, setTab]);

  const canRequest = hasEdgePermission(permissions, "platform:placement:request");
  const canEvaluate = hasEdgePermission(
    permissions,
    "platform:placement:evaluate",
  );
  const canConfirm = hasEdgePermission(
    permissions,
    "platform:placement:confirm",
  );
  const canCancel = hasEdgePermission(permissions, "platform:placement:cancel");
  const canManageCapacity = hasEdgePermission(
    permissions,
    "platform:capacity:manage",
  );
  const canRelease = hasEdgePermission(
    permissions,
    "platform:capacity:release",
  );
  const canManagePolicy = hasEdgePermission(
    permissions,
    "platform:placement_policy:manage",
  );

  const requestsQuery = useQuery({
    queryKey: ["edge", "placement", "requests", { q, status, offset, tab }],
    queryFn: () =>
      placementApi.listRequests({
        q: q || undefined,
        status: status || undefined,
        limit: tab === "overview" ? 100 : LIMIT,
        offset: tab === "overview" ? 0 : offset,
      }),
    enabled:
      canReadAny &&
      (tab === "overview" || tab === "requests") &&
      hasEdgePermission(permissions, "platform:placement:read"),
  });

  const inventoryQuery = useQuery({
    queryKey: ["edge", "capacity", "inventory", { q, status, offset, tab }],
    queryFn: () =>
      placementApi.listInventory({
        status: status || undefined,
        limit: tab === "overview" ? 100 : LIMIT,
        offset: tab === "overview" ? 0 : offset,
      }),
    enabled:
      canReadAny &&
      (tab === "overview" || tab === "capacity") &&
      hasEdgePermission(permissions, "platform:capacity:read"),
  });

  const reservationsQuery = useQuery({
    queryKey: ["edge", "capacity", "reservations", { status, offset }],
    queryFn: () =>
      placementApi.listReservations({
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "capacity" &&
      hasEdgePermission(permissions, "platform:capacity:read"),
  });

  const policiesQuery = useQuery({
    queryKey: ["edge", "placement", "policies", { q, status, offset }],
    queryFn: () =>
      placementApi.listPolicies({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "policies" &&
      hasEdgePermission(permissions, "platform:placement_policy:read"),
  });

  const historyQuery = useQuery({
    queryKey: ["edge", "placement", "history", "overview"],
    queryFn: () =>
      placementApi.listHistory({
        resourceType: "PLACEMENT_DECISION",
        limit: 10,
        offset: 0,
      }),
    enabled:
      canReadAny &&
      tab === "overview" &&
      hasEdgePermission(permissions, "platform:placement:read"),
  });

  const registryProductsQuery = useQuery({
    queryKey: ["edge", "registry", "products", "placement-select"],
    queryFn: () => edgeApi.listRegistryProducts({ limit: 100 }),
    enabled: canRequest && tab === "requests",
  });

  const provisioningRequestsQuery = useQuery({
    queryKey: ["edge", "provisioning-requests", "placement-select"],
    queryFn: async () => {
      const res = await edgeApi.listProvisioningRequests({ limit: 100 });
      return res.data ?? res;
    },
    enabled: canRequest && tab === "requests",
    retry: false,
  });

  const provisioningRequestOptions = useMemo(() => {
    const raw = provisioningRequestsQuery.data as
      | { items?: unknown[] }
      | unknown[]
      | undefined;
    const items = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.items)
        ? raw.items
        : [];
    return items
      .map((row) => {
        const r = row as Record<string, unknown>;
        const id = typeof r.id === "string" ? r.id : "";
        if (!id) return null;
        const status = typeof r.status === "string" ? r.status : "";
        const label = status ? `${id.slice(0, 8)}… · ${status}` : id;
        return { id, label };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [provisioningRequestsQuery.data]);

  const [requestForm, setRequestForm] = useState({
    provisioningRequestId: "",
    productRegistryId: "",
    technicalVersionId: "",
    contractId: "",
    deploymentProfileId: "",
    requestedEnvironmentType: "PRODUCTION",
    requestedDeploymentModel: "SHARED_SAAS",
    platformId: "",
    requestedRegion: "",
    capacityCpu: "",
    capacityMemory: "",
    idempotencyKey: newIdempotencyKey(),
  });

  const versionsQuery = useQuery({
    queryKey: [
      "edge",
      "registry",
      "versions",
      "placement",
      requestForm.productRegistryId,
    ],
    queryFn: () =>
      edgeApi.listRegistryProductVersions(requestForm.productRegistryId, {
        limit: 100,
      }),
    enabled: Boolean(requestForm.productRegistryId) && tab === "requests",
  });

  const contractsQuery = useQuery({
    queryKey: ["edge", "registry", "contracts", "placement-select"],
    queryFn: () => edgeApi.listRegistryControlContracts({ limit: 100 }),
    enabled: canRequest && tab === "requests",
  });

  const profilesQuery = useQuery({
    queryKey: ["edge", "registry", "profiles", "placement-select"],
    queryFn: () => edgeApi.listRegistryDeploymentProfiles({ limit: 100 }),
    enabled: canRequest && tab === "requests",
  });

  const platformsQuery = useQuery({
    queryKey: ["edge", "registry", "platforms", "placement-select"],
    queryFn: () => edgeApi.listRegistryPlatforms({ limit: 100 }),
    enabled: (canRequest || canManageCapacity) && (tab === "requests" || tab === "capacity"),
  });

  const environmentsQuery = useQuery({
    queryKey: ["edge", "registry", "environments", "placement-select"],
    queryFn: () => edgeApi.listRegistryEnvironments({ limit: 100 }),
    enabled: canManageCapacity && tab === "capacity",
  });

  const [capacityForm, setCapacityForm] = useState({
    platformId: "",
    environmentId: "",
    resourceType: "CPU",
    unit: "cores",
    totalCapacity: "",
    unavailableCapacity: "0",
    validUntil: "",
    capacityStatus: "ACTIVE",
  });

  const [policyForm, setPolicyForm] = useState({
    code: "",
    name: "",
    description: "",
    algorithmVersion: "1.0.0",
    policyStatus: "DRAFT",
  });

  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const invalidate = async (...keys: string[][]) => {
    await Promise.all(
      keys.map((key) =>
        queryClient.invalidateQueries({ queryKey: ["edge", ...key] }),
      ),
    );
  };

  const createRequest = useMutation({
    mutationFn: () => {
      const capacityRequirements: Record<string, number> = {};
      if (requestForm.capacityCpu.trim()) {
        capacityRequirements.CPU = Number(requestForm.capacityCpu);
      }
      if (requestForm.capacityMemory.trim()) {
        capacityRequirements.MEMORY = Number(requestForm.capacityMemory);
      }
      return placementApi.createRequest({
        idempotencyKey: requestForm.idempotencyKey.trim(),
        provisioningRequestId: requestForm.provisioningRequestId.trim(),
        productRegistryId: requestForm.productRegistryId,
        technicalVersionId: requestForm.technicalVersionId,
        contractId: requestForm.contractId,
        deploymentProfileId: requestForm.deploymentProfileId,
        requestedEnvironmentType: requestForm.requestedEnvironmentType,
        requestedDeploymentModel: requestForm.requestedDeploymentModel.trim(),
        platformId: requestForm.platformId || undefined,
        requestedRegion: requestForm.requestedRegion.trim() || undefined,
        capacityRequirements:
          Object.keys(capacityRequirements).length > 0
            ? capacityRequirements
            : undefined,
      });
    },
    onSuccess: async () => {
      setRequestForm({
        provisioningRequestId: "",
        productRegistryId: "",
        technicalVersionId: "",
        contractId: "",
        deploymentProfileId: "",
        requestedEnvironmentType: "PRODUCTION",
        requestedDeploymentModel: "SHARED_SAAS",
        platformId: "",
        requestedRegion: "",
        capacityCpu: "",
        capacityMemory: "",
        idempotencyKey: newIdempotencyKey(),
      });
      setFormError(null);
      setRequestOpen(false);
      await invalidate(["placement", "requests"]);
    },
    onError: (err) => setFormError(placementErrMessage(err)),
  });

  const upsertInventory = useMutation({
    mutationFn: () =>
      placementApi.upsertInventory({
        platformId: capacityForm.platformId,
        environmentId: capacityForm.environmentId,
        resourceType: capacityForm.resourceType,
        unit: capacityForm.unit.trim(),
        totalCapacity: Number(capacityForm.totalCapacity),
        unavailableCapacity: Number(capacityForm.unavailableCapacity || 0),
        validUntil: capacityForm.validUntil.includes("T")
          ? new Date(capacityForm.validUntil).toISOString()
          : capacityForm.validUntil,
        capacityStatus: capacityForm.capacityStatus,
        measurementSource: "DECLARED",
      }),
    onSuccess: async () => {
      setCapacityForm({
        platformId: "",
        environmentId: "",
        resourceType: "CPU",
        unit: "cores",
        totalCapacity: "",
        unavailableCapacity: "0",
        validUntil: "",
        capacityStatus: "ACTIVE",
      });
      setFormError(null);
      setCapacityOpen(false);
      await invalidate(["capacity", "inventory"]);
    },
    onError: (err) => setFormError(placementErrMessage(err)),
  });

  const createPolicy = useMutation({
    mutationFn: () =>
      placementApi.createPolicy({
        code: policyForm.code.trim(),
        name: policyForm.name.trim(),
        description: policyForm.description.trim() || undefined,
        algorithmVersion: policyForm.algorithmVersion.trim() || "1.0.0",
        policyStatus: policyForm.policyStatus,
      }),
    onSuccess: async () => {
      setPolicyForm({
        code: "",
        name: "",
        description: "",
        algorithmVersion: "1.0.0",
        policyStatus: "DRAFT",
      });
      setFormError(null);
      setPolicyOpen(false);
      await invalidate(["placement", "policies"]);
    },
    onError: (err) => setFormError(placementErrMessage(err)),
  });

  const switchTab = (next: TabId) => {
    setTab(next);
    setOffset(0);
    setQ("");
    setStatus("");
    setFormError(null);
  };

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return CAPACITY_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => {
          const t = TABS.find((x) => x.id === id);
          return t
            ? hasAnyEdgePermission(permissions, t.permissions)
            : false;
        })
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [permissions]);

  if (platformLoading) return <PlacementLoading />;
  if (!canReadAny) {
    return (
      <PlacementForbidden description="Placement et capacité nécessite platform:placement:read, platform:capacity:read ou platform:placement_policy:read." />
    );
  }

  const registryProducts = unwrapRegistryList<ProductRegistryRecord>(
    registryProductsQuery.data,
  ).items;
  const versions = unwrapRegistryList<ProductTechnicalVersion>(
    versionsQuery.data,
  ).items;
  const contracts = unwrapRegistryList<ProductControlContract>(
    contractsQuery.data,
  ).items;
  const profiles = unwrapRegistryList<DeploymentProfile>(profilesQuery.data)
    .items;
  const platforms = unwrapRegistryList(platformsQuery.data).items as Array<{
    id: string;
    code: string;
    name: string;
  }>;
  const environments = unwrapRegistryList(environmentsQuery.data)
    .items as Array<{
    id: string;
    code: string;
    name: string;
    platformId: string;
  }>;
  const filteredEnvs = capacityForm.platformId
    ? environments.filter((env) => env.platformId === capacityForm.platformId)
    : environments;

  return (
    <EdgeStudioShell
      title="Espace placement et capacité"
      description="Évaluez les demandes de placement par rapport aux instantanés du registre et à l’inventaire de capacité en direct. La confirmation réserve la capacité ; pas d’ID de locataire libre en guise d’autorisation."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => switchTab(id as TabId)}
      className="p-[var(--space-4)] md:p-[var(--space-6)]"
      actions={
        formError ? (
          <p className="type-sm text-[var(--danger)]" role="alert">
            {formError}
          </p>
        ) : (
          <p className="type-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            Gestion de l’écosystème · Placement P7.3
          </p>
        )
      }
    >

      {tab === "overview" ? (
        <OverviewTab
          requestsQuery={requestsQuery}
          inventoryQuery={inventoryQuery}
          historyQuery={historyQuery}
        />
      ) : null}

      {tab === "requests" ? (
        <EdgePermissionGate permission="platform:placement:read">
          <RequestsTab
            query={requestsQuery}
            offset={offset}
            onOffsetChange={setOffset}
            q={q}
            status={status}
            onQChange={(value) => {
              setOffset(0);
              setQ(value);
            }}
            onStatusChange={(value) => {
              setOffset(0);
              setStatus(value);
            }}
            canRequest={canRequest}
            canEvaluate={canEvaluate}
            canConfirm={canConfirm}
            canCancel={canCancel}
            onOpenCreate={() => {
              setFormError(null);
              setRequestOpen(true);
            }}
            actionBusyId={actionBusyId}
            onEvaluate={async (id) => {
              setActionBusyId(id);
              setFormError(null);
              try {
                await placementApi.evaluateRequest(id, {
                  idempotencyKey: newIdempotencyKey(),
                });
                await invalidate(["placement", "requests"]);
              } catch (err) {
                setFormError(placementErrMessage(err));
              } finally {
                setActionBusyId(null);
              }
            }}
            onConfirm={async (id) => {
              setActionBusyId(id);
              setFormError(null);
              try {
                await placementApi.confirmRequest(id);
                await invalidate(["placement", "requests"], ["capacity"]);
              } catch (err) {
                setFormError(placementErrMessage(err));
              } finally {
                setActionBusyId(null);
              }
            }}
            onCancel={async (id) => {
              setActionBusyId(id);
              setFormError(null);
              try {
                await placementApi.cancelRequest(id, {
                  reason: "Annulé depuis la console",
                });
                await invalidate(["placement", "requests"], ["capacity"]);
              } catch (err) {
                setFormError(placementErrMessage(err));
              } finally {
                setActionBusyId(null);
              }
            }}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "capacity" ? (
        <EdgePermissionGate permission="platform:capacity:read">
          <CapacityTab
            inventoryQuery={inventoryQuery}
            reservationsQuery={reservationsQuery}
            offset={offset}
            onOffsetChange={setOffset}
            status={status}
            onStatusChange={(value) => {
              setOffset(0);
              setStatus(value);
            }}
            canManage={canManageCapacity}
            canRelease={canRelease}
            onOpenCreate={() => {
              setFormError(null);
              setCapacityOpen(true);
            }}
            onRelease={async (id, version) => {
              setActionBusyId(id);
              setFormError(null);
              try {
                await placementApi.releaseReservation(id, {
                  expectedVersion: version,
                  reason: "Libéré depuis la console",
                });
                await invalidate(["capacity"]);
              } catch (err) {
                setFormError(placementErrMessage(err));
              } finally {
                setActionBusyId(null);
              }
            }}
            actionBusyId={actionBusyId}
            onPatchStatus={async (row, nextStatus) => {
              setActionBusyId(row.id);
              setFormError(null);
              try {
                await placementApi.patchInventory(row.id, {
                  expectedVersion: row.version,
                  capacityStatus: nextStatus,
                });
                await invalidate(["capacity", "inventory"]);
              } catch (err) {
                setFormError(placementErrMessage(err));
              } finally {
                setActionBusyId(null);
              }
            }}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "policies" ? (
        <EdgePermissionGate permission="platform:placement_policy:read">
          <PoliciesTab
            query={policiesQuery}
            offset={offset}
            onOffsetChange={setOffset}
            q={q}
            status={status}
            onQChange={(value) => {
              setOffset(0);
              setQ(value);
            }}
            onStatusChange={(value) => {
              setOffset(0);
              setStatus(value);
            }}
            canManage={canManagePolicy}
            onOpenCreate={() => {
              setFormError(null);
              setPolicyOpen(true);
            }}
            onActivate={async (row) => {
              setActionBusyId(row.id);
              setFormError(null);
              try {
                await placementApi.patchPolicy(row.id, {
                  expectedVersion: row.version,
                  policyStatus: "ACTIVE",
                });
                await invalidate(["placement", "policies"]);
              } catch (err) {
                setFormError(placementErrMessage(err));
              } finally {
                setActionBusyId(null);
              }
            }}
            actionBusyId={actionBusyId}
          />
        </EdgePermissionGate>
      ) : null}
      {/* Modal forms live outside the section conditionals so submission
          states survive section changes (cf. administrators studio). */}
      <EdgePermissionGate permission="platform:placement:read">
        {canRequest ? (
          <EdgeFormModal
            open={requestOpen}
            onOpenChange={setRequestOpen}
            title="Créer une demande de placement"
            onSubmit={(e) => {
              e.preventDefault();
              createRequest.mutate();
            }}
            submitting={createRequest.isPending}
            submitLabel="Créer la demande"
            error={formError}
            size="lg"
            testId="create-request-form"
            validateStep={(index) => {
              if (index === 0 && !requestForm.provisioningRequestId.trim()) {
                return "La demande de provisionnement est obligatoire.";
              }
              if (
                index === 1 &&
                (!requestForm.productRegistryId ||
                  !requestForm.technicalVersionId ||
                  !requestForm.contractId ||
                  !requestForm.deploymentProfileId)
              ) {
                return "Sélectionnez une verticale, une version technique, un contrat et un profil de déploiement.";
              }
              return true;
            }}
            steps={[
              {
                id: "authorization",
                label: "Autorisation",
                content: (
                  <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                    <ListOrUuidField
                      required
                      aria-label="ID de la demande de provisionnement"
                      value={requestForm.provisioningRequestId}
                      onChange={(v) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          provisioningRequestId: v,
                        }))
                      }
                      options={provisioningRequestOptions}
                      placeholder="Sélectionner une demande de provisionnement…"
                      fallbackPlaceholder="ID de la demande de provisionnement (UUID)"
                    />
                    <input
                      className={fieldControlClass}
                      required
                      placeholder="Clé d’idempotence"
                      value={requestForm.idempotencyKey}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          idempotencyKey: e.target.value,
                        }))
                      }
                      aria-label="Clé d’idempotence"
                    />
                  </div>
                ),
              },
              {
                id: "registry",
                label: "Registre",
                content: (
                  <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                    <Select
                      className={fieldControlClass}
                      required
                      value={requestForm.productRegistryId}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          productRegistryId: e.target.value,
                          technicalVersionId: "",
                        }))
                      }
                      aria-label="Registre des verticales"
                    >
                      <option value="">Registre des verticales…</option>
                      {registryProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </Select>
                    <Select
                      className={fieldControlClass}
                      required
                      value={requestForm.technicalVersionId}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          technicalVersionId: e.target.value,
                        }))
                      }
                      aria-label="Version technique"
                    >
                      <option value="">Version technique…</option>
                      {versions.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.technicalVersion}
                        </option>
                      ))}
                    </Select>
                    <Select
                      className={fieldControlClass}
                      required
                      value={requestForm.contractId}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          contractId: e.target.value,
                        }))
                      }
                      aria-label="Contrat de contrôle"
                    >
                      <option value="">Contrat de contrôle…</option>
                      {contracts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.contractCode}@{c.contractVersion}
                        </option>
                      ))}
                    </Select>
                    <Select
                      className={fieldControlClass}
                      required
                      value={requestForm.deploymentProfileId}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          deploymentProfileId: e.target.value,
                        }))
                      }
                      aria-label="Profil de déploiement"
                    >
                      <option value="">Profil de déploiement…</option>
                      {profiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code}
                        </option>
                      ))}
                    </Select>
                  </div>
                ),
              },
              {
                id: "placement",
                label: "Placement",
                content: (
                  <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                    <Select
                      className={fieldControlClass}
                      value={requestForm.requestedEnvironmentType}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          requestedEnvironmentType: e.target.value,
                        }))
                      }
                      aria-label="Type d’environnement"
                    >
                      {ENVIRONMENT_TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                    <input
                      className={fieldControlClass}
                      required
                      placeholder="Modèle de déploiement"
                      value={requestForm.requestedDeploymentModel}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          requestedDeploymentModel: e.target.value,
                        }))
                      }
                      aria-label="Modèle de déploiement"
                    />
                    <Select
                      className={fieldControlClass}
                      value={requestForm.platformId}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          platformId: e.target.value,
                        }))
                      }
                      aria-label="Plateforme préférée"
                    >
                      <option value="">Plateforme préférée (facultatif)…</option>
                      {platforms.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code}
                        </option>
                      ))}
                    </Select>
                    <input
                      className={fieldControlClass}
                      placeholder="Région demandée (facultatif)"
                      value={requestForm.requestedRegion}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          requestedRegion: e.target.value,
                        }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Besoin en CPU"
                      inputMode="decimal"
                      value={requestForm.capacityCpu}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          capacityCpu: e.target.value,
                        }))
                      }
                      aria-label="Besoin en CPU"
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Besoin en mémoire"
                      inputMode="decimal"
                      value={requestForm.capacityMemory}
                      onChange={(e) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          capacityMemory: e.target.value,
                        }))
                      }
                      aria-label="Besoin en mémoire"
                    />
                  </div>
                ),
              },
            ]}
          />
        ) : null}
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:capacity:read">
        {canManageCapacity ? (
          <EdgeFormModal
            open={capacityOpen}
            onOpenChange={setCapacityOpen}
            title="Enregistrer l’inventaire de capacité"
            onSubmit={(e) => {
              e.preventDefault();
              upsertInventory.mutate();
            }}
            submitting={upsertInventory.isPending}
            submitLabel="Enregistrer l’inventaire"
            error={formError}
            size="lg"
            testId="create-inventory-form"
            validateStep={(index) => {
              if (
                index === 0 &&
                (!capacityForm.platformId || !capacityForm.environmentId)
              ) {
                return "La plateforme et l’environnement sont obligatoires.";
              }
              return true;
            }}
            steps={[
              {
                id: "target",
                label: "Cible",
                content: (
                  <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                    <Select
                      className={fieldControlClass}
                      required
                      value={capacityForm.platformId}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          platformId: e.target.value,
                          environmentId: "",
                        }))
                      }
                      aria-label="Plateforme de capacité"
                    >
                      <option value="">Plateforme…</option>
                      {platforms.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code}
                        </option>
                      ))}
                    </Select>
                    <Select
                      className={fieldControlClass}
                      required
                      value={capacityForm.environmentId}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          environmentId: e.target.value,
                        }))
                      }
                      aria-label="Environnement de capacité"
                    >
                      <option value="">Environnement…</option>
                      {filteredEnvs.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.code}
                        </option>
                      ))}
                    </Select>
                    <Select
                      className={fieldControlClass}
                      value={capacityForm.resourceType}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          resourceType: e.target.value,
                        }))
                      }
                      aria-label="Type de ressource"
                    >
                      {CAPACITY_RESOURCE_TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                    <Select
                      className={fieldControlClass}
                      value={capacityForm.capacityStatus}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          capacityStatus: e.target.value,
                        }))
                      }
                    >
                      {CAPACITY_INVENTORY_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </div>
                ),
              },
              {
                id: "quantities",
                label: "Quantités",
                content: (
                  <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                    <input
                      className={fieldControlClass}
                      required
                      placeholder="Unité"
                      value={capacityForm.unit}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          unit: e.target.value,
                        }))
                      }
                      aria-label="Unité"
                    />
                    <input
                      className={fieldControlClass}
                      required
                      placeholder="Capacité totale"
                      inputMode="decimal"
                      value={capacityForm.totalCapacity}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          totalCapacity: e.target.value,
                        }))
                      }
                      aria-label="Capacité totale"
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Indisponible"
                      inputMode="decimal"
                      value={capacityForm.unavailableCapacity}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          unavailableCapacity: e.target.value,
                        }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      required
                      type="datetime-local"
                      value={capacityForm.validUntil}
                      onChange={(e) =>
                        setCapacityForm((prev) => ({
                          ...prev,
                          validUntil: e.target.value,
                        }))
                      }
                      aria-label="Valable jusqu’au"
                    />
                  </div>
                ),
              },
            ]}
          />
        ) : null}
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:placement_policy:read">
        {canManagePolicy ? (
          <EdgeFormModal
            open={policyOpen}
            onOpenChange={setPolicyOpen}
            title="Créer une politique de placement"
            onSubmit={(e) => {
              e.preventDefault();
              createPolicy.mutate();
            }}
            submitting={createPolicy.isPending}
            submitLabel="Créer la politique"
            error={formError}
            testId="create-policy-form"
            validateStep={(index) => {
              if (
                index === 0 &&
                (!policyForm.code.trim() || !policyForm.name.trim())
              ) {
                return "Le code et le nom sont obligatoires.";
              }
              return true;
            }}
            steps={[
              {
                id: "identity",
                label: "Identité",
                content: (
                  <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                    <input
                      className={fieldControlClass}
                      required
                      placeholder="Code"
                      value={policyForm.code}
                      onChange={(e) =>
                        setPolicyForm((prev) => ({
                          ...prev,
                          code: e.target.value,
                        }))
                      }
                      aria-label="Code de la politique"
                    />
                    <input
                      className={fieldControlClass}
                      required
                      placeholder="Nom"
                      value={policyForm.name}
                      onChange={(e) =>
                        setPolicyForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      aria-label="Nom de la politique"
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Description"
                      value={policyForm.description}
                      onChange={(e) =>
                        setPolicyForm((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                    />
                  </div>
                ),
              },
              {
                id: "versioning",
                label: "Versionnage",
                content: (
                  <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                    <input
                      className={fieldControlClass}
                      placeholder="Version de l’algorithme"
                      value={policyForm.algorithmVersion}
                      onChange={(e) =>
                        setPolicyForm((prev) => ({
                          ...prev,
                          algorithmVersion: e.target.value,
                        }))
                      }
                    />
                    <Select
                      className={fieldControlClass}
                      value={policyForm.policyStatus}
                      onChange={(e) =>
                        setPolicyForm((prev) => ({
                          ...prev,
                          policyStatus: e.target.value,
                        }))
                      }
                      aria-label="Statut de la politique"
                    >
                      {PLACEMENT_POLICY_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </div>
                ),
              },
            ]}
          />
        ) : null}
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}

function OverviewTab({
  requestsQuery,
  inventoryQuery,
  historyQuery,
}: {
  requestsQuery: ReturnType<typeof useQuery>;
  inventoryQuery: ReturnType<typeof useQuery>;
  historyQuery: ReturnType<typeof useQuery>;
}) {
  if (requestsQuery.isLoading || inventoryQuery.isLoading) {
    return <PlacementLoading label="Chargement de la vue d’ensemble…" />;
  }
  if (requestsQuery.isError) {
    return (
      <PlacementError
        description={placementErrMessage(requestsQuery.error)}
        onRetry={() => void requestsQuery.refetch()}
      />
    );
  }

  const requests = unwrapPlacementList<PlacementRequestRecord>(
    requestsQuery.data,
  );
  const inventory = unwrapPlacementList<CapacityInventoryRecord>(
    inventoryQuery.data,
  );
  const history = unwrapPlacementList<PlacementHistoryEntry>(historyQuery.data);

  const counts: Record<string, number> = {};
  for (const r of requests.items) {
    counts[r.requestStatus] = (counts[r.requestStatus] ?? 0) + 1;
  }
  const requiresReview = counts.REQUIRES_REVIEW ?? 0;
  const noCapacity = counts.NO_CAPACITY ?? 0;

  const utilRows = inventory.items.slice(0, 8);

  return (
    <section className="space-y-[var(--space-5)]">
      <div className="grid gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total des demandes" value={String(requests.total)} />
        <StatCard label="Nécessite une revue" value={String(requiresReview)} />
        <StatCard label="Aucune capacité" value={String(noCapacity)} />
        <StatCard
          label="Lignes d’inventaire"
          value={String(inventory.total)}
        />
      </div>

      <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
        <div className="space-y-[var(--space-3)]">
          <h2 className="type-md font-semibold">Nombre par statut</h2>
          {Object.keys(counts).length === 0 ? (
            <PlacementEmpty
              title="Aucune demande de placement"
              description="Créez une demande depuis l’onglet Demandes dès qu’une autorisation de provisionnement est prête."
            />
          ) : (
            <PlacementTableShell headers={["Statut", "Nombre"]}>
              {Object.entries(counts).map(([s, n]) => (
                <tr key={s} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2">
                    <PlacementStatusBadge status={s} />
                  </td>
                  <td className="px-3 py-2">{n}</td>
                </tr>
              ))}
            </PlacementTableShell>
          )}
        </div>

        <div className="space-y-[var(--space-3)]">
          <h2 className="type-md font-semibold">Résumé de l’utilisation</h2>
          {inventoryQuery.isError ? (
            <PlacementError
              description={placementErrMessage(inventoryQuery.error)}
              onRetry={() => void inventoryQuery.refetch()}
            />
          ) : utilRows.length === 0 ? (
            <PlacementEmpty
              title="Aucun inventaire de capacité"
              description="Déclarez l’inventaire avant d’évaluer les réservations de placement."
            />
          ) : (
            <div className="space-y-[var(--space-3)]">
              {utilRows.map((row) => (
                <CapacityMeter
                  key={row.id}
                  label={`${row.resourceType} · ${shortId(row.environmentId)}`}
                  totalCapacity={row.totalCapacity}
                  reservedCapacity={row.reservedCapacity}
                  allocatedCapacity={row.allocatedCapacity}
                  availableCapacity={row.availableCapacity}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-[var(--space-3)]">
        <h2 className="type-md font-semibold">Décisions récentes</h2>
        {historyQuery.isLoading ? (
          <PlacementLoading label="Chargement des décisions…" />
        ) : historyQuery.isError ? (
          <PlacementError
            description={placementErrMessage(historyQuery.error)}
            onRetry={() => void historyQuery.refetch()}
          />
        ) : history.items.length === 0 ? (
          <PlacementEmpty
            title="Aucune décision pour l’instant"
            description="Évaluez une demande de placement pour produire une décision."
          />
        ) : (
          <PlacementTableShell
            headers={["Quand", "Décision", "Action", "De → Vers"]}
          >
            {history.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2 type-xs">
                  {formatPlacementDate(row.createdAt)}
                </td>
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/capacity/decisions/${row.resourceId}`}
                    className="font-mono type-xs text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {shortId(row.resourceId)}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.action}</td>
                <td className="px-3 py-2 type-xs">
                  {row.fromStatus ?? "—"} → {row.toStatus ?? "—"}
                </td>
              </tr>
            ))}
          </PlacementTableShell>
        )}
      </div>
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-[var(--space-4)]">
      <p className="type-xs text-[var(--text-muted)]">{label}</p>
      <p className="mt-1 type-xl font-semibold text-[var(--text-primary)]">
        {value}
      </p>
    </div>
  );
}

function RequestsTab({
  query,
  offset,
  onOffsetChange,
  q,
  status,
  onQChange,
  onStatusChange,
  canRequest,
  canEvaluate,
  canConfirm,
  canCancel,
  onOpenCreate,
  actionBusyId,
  onEvaluate,
  onConfirm,
  onCancel,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  q: string;
  status: string;
  onQChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  canRequest: boolean;
  canEvaluate: boolean;
  canConfirm: boolean;
  canCancel: boolean;
  onOpenCreate: () => void;
  actionBusyId: string | null;
  onEvaluate: (id: string) => void;
  onConfirm: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  const list = unwrapPlacementList<PlacementRequestRecord>(query.data);

  return (
    <section className="space-y-[var(--space-4)]">
      <PlacementFilters
        q={q}
        status={status}
        statusOptions={PLACEMENT_REQUEST_STATUS_OPTIONS}
        onQChange={onQChange}
        onStatusChange={onStatusChange}
        searchLabel="Rechercher des demandes de placement"
      />

      {canRequest ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
          <p className="type-sm font-semibold">Créer une demande de placement</p>
          <p className="type-xs text-[var(--text-muted)]">
            L’identité commerciale provient de la vue d’autorisation de provisionnement. Ne saisissez pas d’ID de locataire libre.
          </p>
          <Button
            size="sm"
            onClick={onOpenCreate}
            data-testid="create-request-open"
          >
            Créer une demande de placement
          </Button>
        </div>
      ) : null}
      {query.isLoading ? (
        <PlacementLoading label="Chargement des demandes…" />
      ) : query.isError ? (
        <PlacementError
          description={placementErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <PlacementEmpty
          title="Aucune demande de placement"
          description="Créez une demande liée à une autorisation de provisionnement acceptée et à des références du registre."
        />
      ) : (
        <>
          <PlacementTableShell
            headers={[
              "ID",
              "Statut",
              "Provisionnement",
              "Registre",
              "Mis à jour",
              "Actions",
            ]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/capacity/requests/${row.id}`}
                    className="font-mono type-xs text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {shortId(row.id)}
                  </Link>
                </td>
                <td className="px-3 py-2">
                  <PlacementStatusBadge status={row.requestStatus} />
                </td>
                <td className="px-3 py-2 font-mono type-xs">
                  {shortId(row.provisioningRequestId)}
                </td>
                <td className="px-3 py-2 font-mono type-xs">
                  {shortId(row.productRegistryId)}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                  {formatPlacementDate(row.updatedAt)}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {canEvaluate ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={actionBusyId === row.id}
                        onClick={() => onEvaluate(row.id)}
                      >
                        Évaluer
                      </Button>
                    ) : null}
                    {canConfirm ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={actionBusyId === row.id}
                        onClick={() => onConfirm(row.id)}
                      >
                        Confirmer
                      </Button>
                    ) : null}
                    {canCancel ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={actionBusyId === row.id}
                        onClick={() => onCancel(row.id)}
                      >
                        Annuler
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </PlacementTableShell>
          <PlacementPagination
            offset={offset}
            limit={LIMIT}
            total={list.total}
            onOffsetChange={onOffsetChange}
          />
        </>
      )}
    </section>
  );
}

function CapacityTab({
  inventoryQuery,
  reservationsQuery,
  offset,
  onOffsetChange,
  status,
  onStatusChange,
  canManage,
  canRelease,
  onOpenCreate,
  onRelease,
  actionBusyId,
  onPatchStatus,
}: {
  inventoryQuery: ReturnType<typeof useQuery>;
  reservationsQuery: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  status: string;
  onStatusChange: (v: string) => void;
  canManage: boolean;
  canRelease: boolean;
  onOpenCreate: () => void;
  onRelease: (id: string, version: number) => void;
  actionBusyId: string | null;
  onPatchStatus: (row: CapacityInventoryRecord, next: string) => void;
}) {
  const inventory = unwrapPlacementList<CapacityInventoryRecord>(
    inventoryQuery.data,
  );
  const reservations = unwrapPlacementList<CapacityReservationRecord>(
    reservationsQuery.data,
  );

  return (
    <section className="space-y-[var(--space-5)]">
      <PlacementFilters
        q=""
        status={status}
        statusOptions={CAPACITY_INVENTORY_STATUS_OPTIONS}
        onQChange={() => undefined}
        onStatusChange={onStatusChange}
        searchLabel="Rechercher une capacité"
        extra={
          <span className="type-xs text-[var(--text-muted)]">
            Filtrer l’inventaire / les réservations par statut
          </span>
        }
      />

      {canManage ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
          <p className="type-sm font-semibold">Enregistrer l’inventaire de capacité</p>
          <Button
            size="sm"
            onClick={onOpenCreate}
            data-testid="create-inventory-open"
          >
            Enregistrer l’inventaire de capacité
          </Button>
        </div>
      ) : null}
      <div className="space-y-[var(--space-3)]">
        <h2 className="type-md font-semibold">Inventaire</h2>
        {inventoryQuery.isLoading ? (
          <PlacementLoading label="Chargement de l’inventaire…" />
        ) : inventoryQuery.isError ? (
          <PlacementError
            description={placementErrMessage(inventoryQuery.error)}
            onRetry={() => void inventoryQuery.refetch()}
          />
        ) : inventory.items.length === 0 ? (
          <PlacementEmpty
            title="Aucune ligne d’inventaire"
            description="Enregistrez l’inventaire de capacité d’un environnement de plateforme avant de placer."
          />
        ) : (
          <>
            <PlacementTableShell
              headers={[
                "Ressource",
                "Plateforme / Env.",
                "Total",
                "Réservé",
                "Alloué",
                "Disponible",
                "Fraîcheur",
                "Utilisation",
                "Actions",
              ]}
            >
              {inventory.items.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
                >
                  <td className="px-3 py-2">
                    {row.resourceType}
                    <div className="type-xs text-[var(--text-muted)]">
                      {row.unit}
                    </div>
                  </td>
                  <td className="px-3 py-2 font-mono type-xs">
                    {shortId(row.platformId)}
                    <br />
                    {shortId(row.environmentId)}
                  </td>
                  <td className="px-3 py-2">{row.totalCapacity}</td>
                  <td className="px-3 py-2">{row.reservedCapacity}</td>
                  <td className="px-3 py-2">{row.allocatedCapacity}</td>
                  <td className="px-3 py-2">{row.availableCapacity}</td>
                  <td className="px-3 py-2">
                    <CapacityFreshnessBadge
                      validUntil={row.validUntil}
                      capacityStatus={row.capacityStatus}
                    />
                    <div className="mt-1 type-xs text-[var(--text-muted)]">
                      jusqu’au {formatPlacementDate(row.validUntil)}
                    </div>
                  </td>
                  <td className="px-3 py-2 min-w-[8rem]">
                    <CapacityMeter
                      totalCapacity={row.totalCapacity}
                      reservedCapacity={row.reservedCapacity}
                      allocatedCapacity={row.allocatedCapacity}
                      availableCapacity={row.availableCapacity}
                    />
                  </td>
                  <td className="px-3 py-2">
                    {canManage && row.capacityStatus === "ACTIVE" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={actionBusyId === row.id}
                        onClick={() => onPatchStatus(row, "SUSPENDED")}
                      >
                        Suspendre
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </PlacementTableShell>
            <PlacementPagination
              offset={offset}
              limit={LIMIT}
              total={inventory.total}
              onOffsetChange={onOffsetChange}
            />
          </>
        )}
      </div>

      <div className="space-y-[var(--space-3)]">
        <h2 className="type-md font-semibold">Réservations</h2>
        <Select
          className={fieldControlClass}
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          aria-label="Filtrer les réservations par statut"
        >
          <option value="">Tous les statuts de réservation</option>
          {CAPACITY_RESERVATION_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        {reservationsQuery.isLoading ? (
          <PlacementLoading label="Chargement des réservations…" />
        ) : reservationsQuery.isError ? (
          <PlacementError
            description={placementErrMessage(reservationsQuery.error)}
            onRetry={() => void reservationsQuery.refetch()}
          />
        ) : reservations.items.length === 0 ? (
          <PlacementEmpty
            title="Aucune réservation"
            description="Les évaluations réussies créent des réservations HELD jusqu’à confirmation ou annulation."
          />
        ) : (
          <PlacementTableShell
            headers={[
              "ID",
              "Statut",
              "Demande",
              "Expire le",
              "Quantités",
              "Actions",
            ]}
          >
            {reservations.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2 font-mono type-xs">
                  {shortId(row.id)}
                </td>
                <td className="px-3 py-2">
                  <PlacementStatusBadge status={row.reservationStatus} />
                </td>
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/capacity/requests/${row.placementRequestId}`}
                    className="font-mono type-xs text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {shortId(row.placementRequestId)}
                  </Link>
                </td>
                <td className="px-3 py-2 type-xs">
                  {formatPlacementDate(row.expiresAt)}
                </td>
                <td className="px-3 py-2 type-xs font-mono">
                  {JSON.stringify(
                    redactPlacementMetadata(
                      row.resourceQuantities as Record<string, unknown>,
                    ),
                  )}
                </td>
                <td className="px-3 py-2">
                  {canRelease && row.reservationStatus === "HELD" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionBusyId === row.id}
                      onClick={() => onRelease(row.id, row.version)}
                    >
                      Libérer
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </PlacementTableShell>
        )}
      </div>
    </section>
  );
}

function PoliciesTab({
  query,
  offset,
  onOffsetChange,
  q,
  status,
  onQChange,
  onStatusChange,
  canManage,
  onOpenCreate,
  onActivate,
  actionBusyId,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  q: string;
  status: string;
  onQChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  canManage: boolean;
  onOpenCreate: () => void;
  onActivate: (row: PlacementPolicyRecord) => void;
  actionBusyId: string | null;
}) {
  const list = unwrapPlacementList<PlacementPolicyRecord>(query.data);

  return (
    <section className="space-y-[var(--space-4)]">
      <PlacementFilters
        q={q}
        status={status}
        statusOptions={PLACEMENT_POLICY_STATUS_OPTIONS}
        onQChange={onQChange}
        onStatusChange={onStatusChange}
        searchLabel="Rechercher des politiques"
      />

      {canManage ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
          <p className="type-sm font-semibold">Créer une politique de placement</p>
          <Button
            size="sm"
            onClick={onOpenCreate}
            data-testid="create-policy-open"
          >
            Créer une politique de placement
          </Button>
        </div>
      ) : null}
      {query.isLoading ? (
        <PlacementLoading label="Chargement des politiques…" />
      ) : query.isError ? (
        <PlacementError
          description={placementErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <PlacementEmpty
          title="Aucune politique de placement"
          description="Créez une politique pour définir les contraintes strictes et les pondérations du scoring."
        />
      ) : (
        <>
          <PlacementTableShell
            headers={[
              "Code",
              "Nom",
              "Version",
              "Statut",
              "Algorithme",
              "Actions",
            ]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2 font-medium">{row.code}</td>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2">{row.policyVersion}</td>
                <td className="px-3 py-2">
                  <PlacementStatusBadge status={row.policyStatus} />
                </td>
                <td className="px-3 py-2 type-xs">{row.algorithmVersion}</td>
                <td className="px-3 py-2">
                  {canManage && row.policyStatus === "DRAFT" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionBusyId === row.id}
                      onClick={() => onActivate(row)}
                    >
                      Activer
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </PlacementTableShell>
          <PlacementPagination
            offset={offset}
            limit={LIMIT}
            total={list.total}
            onOffsetChange={onOffsetChange}
          />
        </>
      )}
    </section>
  );
}
