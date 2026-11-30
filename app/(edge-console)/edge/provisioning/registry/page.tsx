"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { fieldControlClass } from "@/components/ui/field-control";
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
import {
  RegistryFilters,
  RegistryPagination,
  RegistryStatusBadge,
  RegistryTableShell,
  formatRegistryDate,
} from "@/components/edge/registry/shared";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  ENVIRONMENT_TYPE_OPTIONS,
  PLATFORM_TYPE_OPTIONS,
  REGISTRY_STATUS_OPTIONS,
  redactSecureConfigRef,
  registryErrMessage,
  unwrapEdgeData,
  unwrapRegistryList,
} from "@/lib/edge/registry";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeProduct } from "@/types/edge";
import type {
  CompatibilityEvaluation,
  DeploymentProfile,
  ProductControlContract,
  ProductPlatform,
  ProductRegistryRecord,
  ProductTechnicalVersion,
  RegistryHistoryEntry,
  RuntimeEnvironment,
} from "@/types/edge-registry";

type TabId =
  | "products"
  | "versions"
  | "platforms"
  | "environments"
  | "profiles"
  | "contracts"
  | "compatibility"
  | "history";

const TABS: { id: TabId; label: string; permissions: string[] }[] = [
  {
    id: "products",
    label: "Products",
    permissions: ["platform:product_registry:read"],
  },
  {
    id: "versions",
    label: "Versions",
    permissions: ["platform:product_registry:read"],
  },
  {
    id: "platforms",
    label: "Platforms",
    permissions: ["platform:product_platforms:read"],
  },
  {
    id: "environments",
    label: "Environments",
    permissions: ["platform:runtime_environments:read"],
  },
  {
    id: "profiles",
    label: "Profiles",
    permissions: ["platform:deployment_profiles:read"],
  },
  {
    id: "contracts",
    label: "Contracts",
    permissions: ["platform:product_control_contracts:read"],
  },
  {
    id: "compatibility",
    label: "Compatibility",
    permissions: [
      "platform:registry_compatibility:evaluate",
      "platform:product_registry:read",
    ],
  },
  {
    id: "history",
    label: "History",
    permissions: ["platform:registry_history:read"],
  },
];

const REGISTRY_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const REGISTRY_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Products", itemIds: ["products", "versions"] },
  { title: "Runtime", itemIds: ["platforms", "environments", "profiles"] },
  {
    title: "Governance",
    itemIds: ["contracts", "compatibility", "history"],
  },
];

const LIMIT = 20;

export default function RegistryManagementPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Loading registry studio…" />}>
      <RegistryManagementStudio />
    </Suspense>
  );
}

function RegistryManagementStudio() {
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const queryClient = useQueryClient();
  const canReadAny = useMemo(
    () =>
      TABS.some((t) => hasAnyEdgePermission(permissions, t.permissions)) ||
      hasEdgePermission(permissions, "platform:product_registry:read"),
    [permissions],
  );

  const [tab, setTab] = useStudioSectionParam<TabId>(
    "products",
    REGISTRY_SECTION_IDS,
  );
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const allowed = TABS.find((t) =>
      hasAnyEdgePermission(permissions, t.permissions),
    )?.id;
    if (allowed && !hasAnyEdgePermission(
      permissions,
      TABS.find((t) => t.id === tab)?.permissions ?? [],
    )) {
      setTab(allowed);
    }
  }, [permissions, setTab, tab]);

  const canManageProducts = hasEdgePermission(
    permissions,
    "platform:product_registry:manage",
  );
  const canManagePlatforms = hasEdgePermission(
    permissions,
    "platform:product_platforms:manage",
  );
  const canManageEnvironments = hasEdgePermission(
    permissions,
    "platform:runtime_environments:manage",
  );
  const canManageProfiles = hasEdgePermission(
    permissions,
    "platform:deployment_profiles:manage",
  );
  const canManageContracts = hasEdgePermission(
    permissions,
    "platform:product_control_contracts:manage",
  );
  const canEvaluate = hasEdgePermission(
    permissions,
    "platform:registry_compatibility:evaluate",
  );

  const productsQuery = useQuery({
    queryKey: ["edge", "registry", "products", { q, status, offset }],
    queryFn: () =>
      edgeApi.listRegistryProducts({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled: canReadAny && tab === "products",
  });

  const [versionProductId, setVersionProductId] = useState("");
  const versionsQuery = useQuery({
    queryKey: [
      "edge",
      "registry",
      "versions",
      versionProductId,
      { q, status, offset },
    ],
    queryFn: () =>
      edgeApi.listRegistryProductVersions(versionProductId, {
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "versions" &&
      Boolean(versionProductId) &&
      hasEdgePermission(permissions, "platform:product_registry:read"),
  });

  const platformsQuery = useQuery({
    queryKey: ["edge", "registry", "platforms", { q, status, offset }],
    queryFn: () =>
      edgeApi.listRegistryPlatforms({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      (tab === "platforms" ||
        tab === "environments" ||
        tab === "contracts" ||
        tab === "compatibility"),
  });

  const environmentsQuery = useQuery({
    queryKey: ["edge", "registry", "environments", { q, status, offset }],
    queryFn: () =>
      edgeApi.listRegistryEnvironments({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      (tab === "environments" || tab === "compatibility") &&
      hasEdgePermission(permissions, "platform:runtime_environments:read"),
  });

  const profilesQuery = useQuery({
    queryKey: ["edge", "registry", "profiles", { q, status, offset }],
    queryFn: () =>
      edgeApi.listRegistryDeploymentProfiles({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      (tab === "profiles" || tab === "compatibility") &&
      hasEdgePermission(permissions, "platform:deployment_profiles:read"),
  });

  const contractsQuery = useQuery({
    queryKey: ["edge", "registry", "contracts", { q, status, offset }],
    queryFn: () =>
      edgeApi.listRegistryControlContracts({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      (tab === "contracts" || tab === "compatibility") &&
      hasEdgePermission(permissions, "platform:product_control_contracts:read"),
  });

  const compatibilityQuery = useQuery({
    queryKey: ["edge", "registry", "compatibility", { q, status, offset }],
    queryFn: () =>
      edgeApi.listRegistryCompatibilityEvaluations({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled: canReadAny && tab === "compatibility",
  });

  const historyQuery = useQuery({
    queryKey: ["edge", "registry", "history", { q, status, offset }],
    queryFn: () =>
      edgeApi.listRegistryHistory({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "history" &&
      hasEdgePermission(permissions, "platform:registry_history:read"),
  });

  const catalogProductsQuery = useQuery({
    queryKey: ["edge", "products", "registry-select"],
    queryFn: () => edgeApi.listProducts({ limit: 100 }),
    enabled:
      canManageProducts || canManageContracts || tab === "versions",
  });

  const registryProductsForSelectQuery = useQuery({
    queryKey: ["edge", "registry", "products", "select"],
    queryFn: () => edgeApi.listRegistryProducts({ limit: 100 }),
    enabled: tab === "versions" || tab === "compatibility",
  });

  const catalogProducts = useMemo(() => {
    const raw = unwrapEdgeData<EdgeProduct[] | { items?: EdgeProduct[] }>(
      catalogProductsQuery.data,
    );
    if (Array.isArray(raw)) return raw;
    return raw?.items ?? [];
  }, [catalogProductsQuery.data]);

  const registryProducts = useMemo(
    () => unwrapRegistryList<ProductRegistryRecord>(registryProductsForSelectQuery.data).items,
    [registryProductsForSelectQuery.data],
  );

  const platforms = useMemo(
    () => unwrapRegistryList<ProductPlatform>(platformsQuery.data).items,
    [platformsQuery.data],
  );

  const [productForm, setProductForm] = useState({
    productId: "",
    code: "",
    name: "",
    description: "",
  });
  const [versionForm, setVersionForm] = useState({
    technicalVersion: "",
    releaseChannel: "STABLE",
    changeSummary: "",
  });
  const [platformForm, setPlatformForm] = useState({
    code: "",
    name: "",
    description: "",
    platformType: "SHARED_SAAS_PLATFORM",
    secureConfigRef: "",
  });
  const [envForm, setEnvForm] = useState({
    platformId: "",
    code: "",
    name: "",
    environmentType: "PRODUCTION",
    region: "",
  });
  const [contractForm, setContractForm] = useState({
    productId: "",
    platformId: "",
    contractCode: "",
    contractVersion: "1.0.0",
    schemaVersion: "1.0",
    connectivityModel: "S2S",
  });
  const [compatForm, setCompatForm] = useState({
    productRegistryId: "",
    technicalVersionId: "",
    platformId: "",
    environmentId: "",
    profileId: "",
    contractId: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [productOpen, setProductOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [platformOpen, setPlatformOpen] = useState(false);
  const [envOpen, setEnvOpen] = useState(false);
  const [contractOpen, setContractOpen] = useState(false);
  const [compatOpen, setCompatOpen] = useState(false);

  const compatVersionsQuery = useQuery({
    queryKey: [
      "edge",
      "registry",
      "versions",
      "compat",
      compatForm.productRegistryId,
    ],
    queryFn: () =>
      edgeApi.listRegistryProductVersions(compatForm.productRegistryId, {
        limit: 100,
      }),
    enabled:
      tab === "compatibility" && Boolean(compatForm.productRegistryId),
  });

  const invalidate = async (keys: string[]) => {
    await queryClient.invalidateQueries({ queryKey: ["edge", "registry", ...keys] });
  };

  const createProduct = useMutation({
    mutationFn: () =>
      edgeApi.createRegistryProduct({
        productId: productForm.productId,
        code: productForm.code.trim(),
        name: productForm.name.trim(),
        description: productForm.description.trim() || null,
      }),
    onSuccess: async () => {
      setProductOpen(false);
      setProductForm({ productId: "", code: "", name: "", description: "" });
      setFormError(null);
      await invalidate(["products"]);
    },
    onError: (err) => setFormError(registryErrMessage(err)),
  });

  const createVersion = useMutation({
    mutationFn: () =>
      edgeApi.createRegistryProductVersion(versionProductId, {
        technicalVersion: versionForm.technicalVersion.trim(),
        releaseChannel: versionForm.releaseChannel.trim().toUpperCase() || "STABLE",
        changeSummary: versionForm.changeSummary.trim() || null,
      }),
    onSuccess: async () => {
      setVersionOpen(false);
      setVersionForm({
        technicalVersion: "",
        releaseChannel: "STABLE",
        changeSummary: "",
      });
      setFormError(null);
      await invalidate(["versions"]);
    },
    onError: (err) => setFormError(registryErrMessage(err)),
  });

  const createPlatform = useMutation({
    mutationFn: () =>
      edgeApi.createRegistryPlatform({
        code: platformForm.code.trim(),
        name: platformForm.name.trim(),
        description: platformForm.description.trim() || null,
        platformType: platformForm.platformType,
        secureConfigRef: platformForm.secureConfigRef.trim() || null,
      }),
    onSuccess: async () => {
      setPlatformOpen(false);
      setPlatformForm({
        code: "",
        name: "",
        description: "",
        platformType: "SHARED_SAAS_PLATFORM",
        secureConfigRef: "",
      });
      setFormError(null);
      await invalidate(["platforms"]);
    },
    onError: (err) => setFormError(registryErrMessage(err)),
  });

  const createEnvironment = useMutation({
    mutationFn: () =>
      edgeApi.createRegistryEnvironment({
        platformId: envForm.platformId,
        code: envForm.code.trim(),
        name: envForm.name.trim(),
        environmentType: envForm.environmentType,
        region: envForm.region.trim() || null,
      }),
    onSuccess: async () => {
      setEnvOpen(false);
      setEnvForm({
        platformId: "",
        code: "",
        name: "",
        environmentType: "PRODUCTION",
        region: "",
      });
      setFormError(null);
      await invalidate(["environments"]);
    },
    onError: (err) => setFormError(registryErrMessage(err)),
  });

  const createContract = useMutation({
    mutationFn: () =>
      edgeApi.createRegistryControlContract({
        productId: contractForm.productId,
        platformId: contractForm.platformId,
        contractCode: contractForm.contractCode.trim(),
        contractVersion: contractForm.contractVersion.trim(),
        schemaVersion: contractForm.schemaVersion.trim(),
        connectivityModel: contractForm.connectivityModel.trim(),
      }),
    onSuccess: async () => {
      setContractOpen(false);
      setContractForm({
        productId: "",
        platformId: "",
        contractCode: "",
        contractVersion: "1.0.0",
        schemaVersion: "1.0",
        connectivityModel: "S2S",
      });
      setFormError(null);
      await invalidate(["contracts"]);
    },
    onError: (err) => setFormError(registryErrMessage(err)),
  });

  const evaluateCompat = useMutation({
    mutationFn: () => edgeApi.evaluateRegistryCompatibility(compatForm),
    onSuccess: async () => {
      setCompatOpen(false);
      setFormError(null);
      await invalidate(["compatibility"]);
    },
    onError: (err) => setFormError(registryErrMessage(err)),
  });

  const switchTab = (next: TabId) => {
    setTab(next);
    setOffset(0);
    setQ("");
    setStatus("");
    setFormError(null);
  };

  if (platformLoading) return <EdgeLoadingState />;
  if (!canReadAny) {
    return (
      <EdgeForbiddenState description="Registry Management requires at least one platform:product_registry / platforms / environments / profiles / contracts / compatibility / history read permission." />
    );
  }

  const statusOptionsForTab =
    tab === "products"
      ? REGISTRY_STATUS_OPTIONS.product
      : tab === "versions"
        ? REGISTRY_STATUS_OPTIONS.version
        : tab === "platforms"
          ? REGISTRY_STATUS_OPTIONS.platform
          : tab === "environments"
            ? REGISTRY_STATUS_OPTIONS.environment
            : tab === "profiles"
              ? REGISTRY_STATUS_OPTIONS.profile
              : tab === "contracts"
                ? REGISTRY_STATUS_OPTIONS.contract
                : tab === "compatibility"
                  ? REGISTRY_STATUS_OPTIONS.compatibility
                  : [];

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return REGISTRY_STUDIO_GROUPS.map((g) => ({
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

  return (
    <EdgeStudioShell
      title="Registry studio"
      description="Product, platform, runtime environment, deployment profile, and control-contract registries. Compatibility evaluation is deterministic — no mock success paths."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => switchTab(id as TabId)}
      className="p-[var(--space-4)] md:p-[var(--space-6)]"
      actions={
        <p className="type-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
          Ecosystem Management · P7.2 Registry
        </p>
      }
    >
      {tab !== "history" ? (
        <RegistryFilters
          q={q}
          status={status}
          statusOptions={statusOptionsForTab}
          onQChange={(value) => {
            setOffset(0);
            setQ(value);
          }}
          onStatusChange={(value) => {
            setOffset(0);
            setStatus(value);
          }}
          extra={
            tab === "versions" ? (
              <Select
                className={fieldControlClass}
                value={versionProductId}
                onChange={(e) => {
                  setOffset(0);
                  setVersionProductId(e.target.value);
                }}
                aria-label="Product registry"
              >
                <option value="">Select product registry…</option>
                {registryProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </Select>
            ) : null
          }
        />
      ) : (
        <RegistryFilters
          q={q}
          status={status}
          statusOptions={[]}
          onQChange={(value) => {
            setOffset(0);
            setQ(value);
          }}
          onStatusChange={(value) => {
            setOffset(0);
            setStatus(value);
          }}
        />
      )}

      {tab === "products" ? (
        <EdgePermissionGate permission="platform:product_registry:read">
          <ProductsTab
            query={productsQuery}
            offset={offset}
            onOffsetChange={setOffset}
            canManage={canManageProducts}
            onCreateOpen={() => {
              setFormError(null);
              setProductOpen(true);
            }}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "versions" ? (
        <EdgePermissionGate permission="platform:product_registry:read">
          <VersionsTab
            productId={versionProductId}
            query={versionsQuery}
            offset={offset}
            onOffsetChange={setOffset}
            canManage={canManageProducts}
            onCreateOpen={() => {
              setFormError(null);
              setVersionOpen(true);
            }}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "platforms" ? (
        <EdgePermissionGate permission="platform:product_platforms:read">
          <PlatformsTab
            query={platformsQuery}
            offset={offset}
            onOffsetChange={setOffset}
            canManage={canManagePlatforms}
            onCreateOpen={() => {
              setFormError(null);
              setPlatformOpen(true);
            }}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "environments" ? (
        <EdgePermissionGate permission="platform:runtime_environments:read">
          <EnvironmentsTab
            query={environmentsQuery}
            offset={offset}
            onOffsetChange={setOffset}
            canManage={canManageEnvironments}
            onCreateOpen={() => {
              setFormError(null);
              setEnvOpen(true);
            }}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "profiles" ? (
        <EdgePermissionGate permission="platform:deployment_profiles:read">
          <ProfilesTab
            query={profilesQuery}
            offset={offset}
            onOffsetChange={setOffset}
            canManage={canManageProfiles}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "contracts" ? (
        <EdgePermissionGate permission="platform:product_control_contracts:read">
          <ContractsTab
            query={contractsQuery}
            offset={offset}
            onOffsetChange={setOffset}
            canManage={canManageContracts}
            onCreateOpen={() => {
              setFormError(null);
              setContractOpen(true);
            }}
          />
        </EdgePermissionGate>
      ) : null}

      {tab === "compatibility" ? (
        <CompatibilityTab
          canEvaluate={canEvaluate}
          query={compatibilityQuery}
          offset={offset}
          onOffsetChange={setOffset}
          onCreateOpen={() => {
            setFormError(null);
            setCompatOpen(true);
          }}
        />
      ) : null}

      {tab === "history" ? (
        <EdgePermissionGate permission="platform:registry_history:read">
          <HistoryTab
            query={historyQuery}
            offset={offset}
            onOffsetChange={setOffset}
          />
        </EdgePermissionGate>
      ) : null}

      {/* Form modals live outside the tab conditionals (same permission gates
          as the original inline forms) so they survive section changes. */}
      <EdgePermissionGate permission="platform:product_registry:read">
        <EdgeFormModal
          open={productOpen}
          onOpenChange={setProductOpen}
          title="Create product registry entry"
          onSubmit={() => createProduct.mutate()}
          submitting={createProduct.isPending}
          submitLabel="Create"
          error={formError}
          size="md"
          testId="create-product-registry-entry-form"
        >
          <div className="grid gap-[var(--space-3)] md:grid-cols-2">
            <Select
              className={fieldControlClass}
              required
              value={productForm.productId}
              onChange={(e) =>
                setProductForm({ ...productForm, productId: e.target.value })
              }
            >
              <option value="">Catalog product…</option>
              {catalogProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
            <input
              className={fieldControlClass}
              required
              placeholder="Registry code"
              value={productForm.code}
              onChange={(e) =>
                setProductForm({ ...productForm, code: e.target.value })
              }
            />
            <input
              className={fieldControlClass}
              required
              placeholder="Name"
              value={productForm.name}
              onChange={(e) =>
                setProductForm({ ...productForm, name: e.target.value })
              }
            />
            <input
              className={fieldControlClass}
              placeholder="Description"
              value={productForm.description}
              onChange={(e) =>
                setProductForm({ ...productForm, description: e.target.value })
              }
            />
          </div>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:product_registry:read">
        <EdgeFormModal
          open={versionOpen}
          onOpenChange={setVersionOpen}
          title="Create technical version"
          onSubmit={() => createVersion.mutate()}
          submitting={createVersion.isPending}
          submitLabel="Create version"
          error={formError}
          size="md"
          testId="create-technical-version-form"
        >
          <div className="grid gap-[var(--space-3)] md:grid-cols-3">
            <input
              className={fieldControlClass}
              required
              placeholder="Technical version (e.g. 1.2.0)"
              value={versionForm.technicalVersion}
              onChange={(e) =>
                setVersionForm({
                  ...versionForm,
                  technicalVersion: e.target.value,
                })
              }
            />
            <Select
              className={fieldControlClass}
              required
              value={versionForm.releaseChannel}
              onChange={(e) =>
                setVersionForm({
                  ...versionForm,
                  releaseChannel: e.target.value,
                })
              }
            >
              <option value="STABLE">STABLE</option>
              <option value="LTS">LTS</option>
              <option value="BETA">BETA</option>
              <option value="DEV">DEV</option>
              <option value="HOTFIX">HOTFIX</option>
            </Select>
            <input
              className={fieldControlClass}
              placeholder="Change summary"
              value={versionForm.changeSummary}
              onChange={(e) =>
                setVersionForm({
                  ...versionForm,
                  changeSummary: e.target.value,
                })
              }
            />
          </div>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:product_platforms:read">
        <EdgeFormModal
          open={platformOpen}
          onOpenChange={setPlatformOpen}
          title="Create platform"
          onSubmit={() => createPlatform.mutate()}
          submitting={createPlatform.isPending}
          submitLabel="Create"
          error={formError}
          size="md"
          testId="create-platform-form"
          validateStep={(index) => {
            if (index !== 0) return true;
            if (!platformForm.code.trim() || !platformForm.name.trim()) {
              return "Code and name are required.";
            }
            return true;
          }}
          steps={[
            {
              id: "identification",
              label: "Identification",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Code"
                    value={platformForm.code}
                    onChange={(e) =>
                      setPlatformForm({ ...platformForm, code: e.target.value })
                    }
                  />
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Name"
                    value={platformForm.name}
                    onChange={(e) =>
                      setPlatformForm({
                        ...platformForm,
                        name: e.target.value,
                      })
                    }
                  />
                </div>
              ),
            },
            {
              id: "configuration",
              label: "Configuration",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <Select
                    className={fieldControlClass}
                    value={platformForm.platformType}
                    onChange={(e) =>
                      setPlatformForm({
                        ...platformForm,
                        platformType: e.target.value,
                      })
                    }
                  >
                    {PLATFORM_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                  <input
                    className={fieldControlClass}
                    placeholder="Description"
                    value={platformForm.description}
                    onChange={(e) =>
                      setPlatformForm({
                        ...platformForm,
                        description: e.target.value,
                      })
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Secure config ref (opaque handle only)"
                    value={platformForm.secureConfigRef}
                    onChange={(e) =>
                      setPlatformForm({
                        ...platformForm,
                        secureConfigRef: e.target.value,
                      })
                    }
                  />
                </div>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:runtime_environments:read">
        <EdgeFormModal
          open={envOpen}
          onOpenChange={setEnvOpen}
          title="Create runtime environment"
          onSubmit={() => createEnvironment.mutate()}
          submitting={createEnvironment.isPending}
          submitLabel="Create"
          error={formError}
          size="md"
          testId="create-runtime-environment-form"
          validateStep={(index) => {
            if (index !== 0) return true;
            if (!envForm.platformId) return "Select a platform.";
            return true;
          }}
          steps={[
            {
              id: "platform",
              label: "Platform",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <Select
                    className={fieldControlClass}
                    required
                    value={envForm.platformId}
                    onChange={(e) =>
                      setEnvForm({ ...envForm, platformId: e.target.value })
                    }
                  >
                    <option value="">Platform…</option>
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    className={fieldControlClass}
                    value={envForm.environmentType}
                    onChange={(e) =>
                      setEnvForm({
                        ...envForm,
                        environmentType: e.target.value,
                      })
                    }
                  >
                    {ENVIRONMENT_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </div>
              ),
            },
            {
              id: "identity",
              label: "Identity",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Code"
                    value={envForm.code}
                    onChange={(e) =>
                      setEnvForm({ ...envForm, code: e.target.value })
                    }
                  />
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Name"
                    value={envForm.name}
                    onChange={(e) =>
                      setEnvForm({ ...envForm, name: e.target.value })
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Region"
                    value={envForm.region}
                    onChange={(e) =>
                      setEnvForm({ ...envForm, region: e.target.value })
                    }
                  />
                </div>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:product_control_contracts:read">
        <EdgeFormModal
          open={contractOpen}
          onOpenChange={setContractOpen}
          title="Create control contract"
          onSubmit={() => createContract.mutate()}
          submitting={createContract.isPending}
          submitLabel="Create"
          error={formError}
          size="md"
          testId="create-control-contract-form"
          validateStep={(index) => {
            if (index !== 0) return true;
            if (!contractForm.productId || !contractForm.platformId) {
              return "Catalog product and platform are required.";
            }
            return true;
          }}
          steps={[
            {
              id: "parties",
              label: "Parties",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <Select
                    className={fieldControlClass}
                    required
                    value={contractForm.productId}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        productId: e.target.value,
                      })
                    }
                  >
                    <option value="">Catalog product…</option>
                    {catalogProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    className={fieldControlClass}
                    required
                    value={contractForm.platformId}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        platformId: e.target.value,
                      })
                    }
                  >
                    <option value="">Platform…</option>
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </Select>
                </div>
              ),
            },
            {
              id: "definition",
              label: "Definition",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Contract code"
                    value={contractForm.contractCode}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        contractCode: e.target.value,
                      })
                    }
                  />
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Contract version"
                    value={contractForm.contractVersion}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        contractVersion: e.target.value,
                      })
                    }
                  />
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Schema version"
                    value={contractForm.schemaVersion}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        schemaVersion: e.target.value,
                      })
                    }
                  />
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Connectivity model"
                    value={contractForm.connectivityModel}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        connectivityModel: e.target.value,
                      })
                    }
                  />
                </div>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:registry_compatibility:evaluate">
        <EdgeFormModal
          open={compatOpen}
          onOpenChange={setCompatOpen}
          title="Evaluate compatibility"
          onSubmit={() => evaluateCompat.mutate()}
          submitting={evaluateCompat.isPending}
          submitLabel="Evaluate"
          error={formError}
          size="md"
          testId="evaluate-compatibility-form"
          validateStep={(index) => {
            if (index !== 0) return true;
            if (
              !compatForm.productRegistryId ||
              !compatForm.technicalVersionId
            ) {
              return "Select a product registry and technical version.";
            }
            return true;
          }}
          steps={[
            {
              id: "baseline",
              label: "Baseline",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <Select
                    className={fieldControlClass}
                    required
                    value={compatForm.productRegistryId}
                    onChange={(e) =>
                      setCompatForm({
                        ...compatForm,
                        productRegistryId: e.target.value,
                        technicalVersionId: "",
                      })
                    }
                  >
                    <option value="">Product registry…</option>
                    {registryProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    className={fieldControlClass}
                    required
                    value={compatForm.technicalVersionId}
                    onChange={(e) =>
                      setCompatForm({
                        ...compatForm,
                        technicalVersionId: e.target.value,
                      })
                    }
                  >
                    <option value="">Technical version…</option>
                    {unwrapRegistryList<ProductTechnicalVersion>(
                      compatVersionsQuery.data,
                    ).items.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.technicalVersion} ({v.versionStatus})
                      </option>
                    ))}
                  </Select>
                </div>
              ),
            },
            {
              id: "target",
              label: "Target stack",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <Select
                    className={fieldControlClass}
                    required
                    value={compatForm.platformId}
                    onChange={(e) =>
                      setCompatForm({
                        ...compatForm,
                        platformId: e.target.value,
                      })
                    }
                  >
                    <option value="">Platform…</option>
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code}
                      </option>
                    ))}
                  </Select>
                  <Select
                    className={fieldControlClass}
                    required
                    value={compatForm.environmentId}
                    onChange={(e) =>
                      setCompatForm({
                        ...compatForm,
                        environmentId: e.target.value,
                      })
                    }
                  >
                    <option value="">Environment…</option>
                    {unwrapRegistryList<RuntimeEnvironment>(
                      environmentsQuery.data,
                    ).items.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.code}
                      </option>
                    ))}
                  </Select>
                  <Select
                    className={fieldControlClass}
                    required
                    value={compatForm.profileId}
                    onChange={(e) =>
                      setCompatForm({
                        ...compatForm,
                        profileId: e.target.value,
                      })
                    }
                  >
                    <option value="">Profile…</option>
                    {unwrapRegistryList<DeploymentProfile>(
                      profilesQuery.data,
                    ).items.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code}
                      </option>
                    ))}
                  </Select>
                  <Select
                    className={fieldControlClass}
                    required
                    value={compatForm.contractId}
                    onChange={(e) =>
                      setCompatForm({
                        ...compatForm,
                        contractId: e.target.value,
                      })
                    }
                  >
                    <option value="">Contract…</option>
                    {unwrapRegistryList<ProductControlContract>(
                      contractsQuery.data,
                    ).items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.contractCode}@{c.contractVersion}
                      </option>
                    ))}
                  </Select>
                </div>
              ),
            },
          ]}
        />
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}

function ProductsTab({
  query,
  offset,
  onOffsetChange,
  canManage,
  onCreateOpen,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  canManage: boolean;
  onCreateOpen: () => void;
}) {
  const list = unwrapRegistryList<ProductRegistryRecord>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {canManage ? (
        <div className="grid gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)] md:grid-cols-2">
          <p className="type-sm font-semibold md:col-span-2">
            Create product registry entry
          </p>
          <div className="md:col-span-2">
            <Button
              size="sm"
              onClick={onCreateOpen}
              data-testid="create-product-registry-entry-open"
            >
              Create product registry entry
            </Button>
          </div>
        </div>
      ) : null}

      {query.isLoading ? (
        <EdgeLoadingState label="Loading products…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={registryErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No product registry entries"
          description="Create a registry entry linked to a catalog product."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={[
              "Code",
              "Name",
              "Product",
              "Status",
              "Certification",
              "Provisionable",
              "Updated",
            ]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/registry/products/${row.id}`}
                    className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {row.code}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2 font-mono type-xs">
                  {row.productId.slice(0, 8)}…
                </td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.registryStatus} />
                </td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.certificationStatus} />
                </td>
                <td className="px-3 py-2">
                  {row.provisionable ? "Yes" : "No"}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                  {formatRegistryDate(row.updatedAt)}
                </td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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

function VersionsTab({
  productId,
  query,
  offset,
  onOffsetChange,
  canManage,
  onCreateOpen,
}: {
  productId: string;
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  canManage: boolean;
  onCreateOpen: () => void;
}) {
  if (!productId) {
    return (
      <EdgeEmptyState
        title="Select a product registry"
        description="Technical versions are scoped to a product registry entry."
      />
    );
  }
  const list = unwrapRegistryList<ProductTechnicalVersion>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {canManage ? (
        <div className="grid gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)] md:grid-cols-3">
          <p className="type-sm font-semibold md:col-span-3">
            Create technical version
          </p>
          <div className="md:col-span-3">
            <Button
              size="sm"
              onClick={onCreateOpen}
              data-testid="create-technical-version-open"
            >
              Create technical version
            </Button>
          </div>
        </div>
      ) : null}
      {query.isLoading ? (
        <EdgeLoadingState label="Loading versions…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={registryErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No technical versions"
          description="Publish a technical version for this product registry."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={["Version", "Channel", "Status", "Support ends", "Updated"]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/registry/versions/${row.id}`}
                    className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {row.technicalVersion}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.releaseChannel}</td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.versionStatus} />
                </td>
                <td className="px-3 py-2 type-xs">
                  {formatRegistryDate(row.supportEndsAt)}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                  {formatRegistryDate(row.updatedAt)}
                </td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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

function PlatformsTab({
  query,
  offset,
  onOffsetChange,
  canManage,
  onCreateOpen,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  canManage: boolean;
  onCreateOpen: () => void;
}) {
  const list = unwrapRegistryList<ProductPlatform>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {canManage ? (
        <div className="grid gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)] md:grid-cols-2">
          <p className="type-sm font-semibold md:col-span-2">Create platform</p>
          <div className="md:col-span-2">
            <Button
              size="sm"
              onClick={onCreateOpen}
              data-testid="create-platform-open"
            >
              Create platform
            </Button>
          </div>
        </div>
      ) : null}
      {query.isLoading ? (
        <EdgeLoadingState label="Loading platforms…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={registryErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No platforms"
          description="Register a product platform before binding environments."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={[
              "Code",
              "Name",
              "Type",
              "Status",
              "Certification",
              "Secure config",
              "Updated",
            ]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/registry/platforms/${row.id}`}
                    className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {row.code}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2 type-xs">{row.platformType}</td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.operationalStatus} />
                </td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.certificationStatus} />
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                  {redactSecureConfigRef(row.secureConfigRef)}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                  {formatRegistryDate(row.updatedAt)}
                </td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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

function EnvironmentsTab({
  query,
  offset,
  onOffsetChange,
  canManage,
  onCreateOpen,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  canManage: boolean;
  onCreateOpen: () => void;
}) {
  const list = unwrapRegistryList<RuntimeEnvironment>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {canManage ? (
        <div className="grid gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)] md:grid-cols-2">
          <p className="type-sm font-semibold md:col-span-2">
            Create runtime environment
          </p>
          <div className="md:col-span-2">
            <Button
              size="sm"
              onClick={onCreateOpen}
              data-testid="create-runtime-environment-open"
            >
              Create runtime environment
            </Button>
          </div>
        </div>
      ) : null}
      {query.isLoading ? (
        <EdgeLoadingState label="Loading environments…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={registryErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No environments"
          description="Attach runtime environments to a registered platform."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={["Code", "Name", "Type", "Platform", "Status", "Region"]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/registry/environments/${row.id}`}
                    className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {row.code}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2 type-xs">{row.environmentType}</td>
                <td className="px-3 py-2 font-mono type-xs">
                  {row.platformId.slice(0, 8)}…
                </td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.environmentStatus} />
                </td>
                <td className="px-3 py-2">{row.region ?? "—"}</td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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

function ProfilesTab({
  query,
  offset,
  onOffsetChange,
  canManage,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  canManage: boolean;
}) {
  const list = unwrapRegistryList<DeploymentProfile>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {canManage ? (
        <p className="type-sm text-[var(--text-secondary)]">
          Deployment profiles are seeded by the platform. Open a profile to
          update metadata or apply lifecycle transitions.
        </p>
      ) : null}
      {query.isLoading ? (
        <EdgeLoadingState label="Loading profiles…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={registryErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No deployment profiles"
          description="Profiles appear once seeded by the control plane."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={[
              "Code",
              "Name",
              "Isolation",
              "Status",
              "Certification",
              "Version",
            ]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/registry/profiles/${row.id}`}
                    className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {row.code}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.name}</td>
                <td className="px-3 py-2 type-xs">{row.isolationModel}</td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.profileStatus} />
                </td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.certificationStatus} />
                </td>
                <td className="px-3 py-2">{row.profileVersion}</td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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

function ContractsTab({
  query,
  offset,
  onOffsetChange,
  canManage,
  onCreateOpen,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  canManage: boolean;
  onCreateOpen: () => void;
}) {
  const list = unwrapRegistryList<ProductControlContract>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {canManage ? (
        <div className="grid gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)] md:grid-cols-2">
          <p className="type-sm font-semibold md:col-span-2">
            Create control contract
          </p>
          <div className="md:col-span-2">
            <Button
              size="sm"
              onClick={onCreateOpen}
              data-testid="create-control-contract-open"
            >
              Create control contract
            </Button>
          </div>
        </div>
      ) : null}
      {query.isLoading ? (
        <EdgeLoadingState label="Loading contracts…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={registryErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No control contracts"
          description="Create a product control contract between a catalog product and platform."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={[
              "Code",
              "Version",
              "Product",
              "Platform",
              "Status",
              "Immutable",
            ]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/registry/contracts/${row.id}`}
                    className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {row.contractCode}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.contractVersion}</td>
                <td className="px-3 py-2 font-mono type-xs">
                  {row.productId.slice(0, 8)}…
                </td>
                <td className="px-3 py-2 font-mono type-xs">
                  {row.platformId.slice(0, 8)}…
                </td>
                <td className="px-3 py-2">
                  <RegistryStatusBadge status={row.contractStatus} />
                </td>
                <td className="px-3 py-2">{row.immutable ? "Yes" : "No"}</td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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

function CompatibilityTab({
  canEvaluate,
  query,
  offset,
  onOffsetChange,
  onCreateOpen,
}: {
  canEvaluate: boolean;
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
  onCreateOpen: () => void;
}) {
  const list = unwrapRegistryList<CompatibilityEvaluation>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {canEvaluate ? (
        <div className="grid gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)] md:grid-cols-2">
          <p className="type-sm font-semibold md:col-span-2">
            Evaluate compatibility
          </p>
          <div className="md:col-span-2">
            <Button
              size="sm"
              onClick={onCreateOpen}
              data-testid="evaluate-compatibility-open"
            >
              Evaluate compatibility
            </Button>
          </div>
        </div>
      ) : (
        <EdgeForbiddenState description="Compatibility evaluation requires platform:registry_compatibility:evaluate" />
      )}

      {query.isLoading ? (
        <EdgeLoadingState label="Loading evaluations…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={
            query.error instanceof EdgeApiError && query.error.status === 403
              ? "Forbidden"
              : registryErrMessage(query.error)
          }
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No evaluations yet"
          description="Run a compatibility evaluation to persist a deterministic result."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={["Result", "Product", "Platform", "Reasons", "Evaluated"]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/registry/compatibility/${row.id}`}
                    className="inline-flex"
                  >
                    <RegistryStatusBadge status={row.result} />
                  </Link>
                </td>
                <td className="px-3 py-2 font-mono type-xs">
                  {row.productRegistryId?.slice(0, 8) ?? "—"}…
                </td>
                <td className="px-3 py-2 font-mono type-xs">
                  {row.platformId?.slice(0, 8) ?? "—"}…
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                  {row.reasons?.slice(0, 2).join("; ") || "—"}
                </td>
                <td className="px-3 py-2 type-xs">
                  {formatRegistryDate(row.evaluatedAt)}
                </td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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

function HistoryTab({
  query,
  offset,
  onOffsetChange,
}: {
  query: ReturnType<typeof useQuery>;
  offset: number;
  onOffsetChange: (n: number) => void;
}) {
  const list = unwrapRegistryList<RegistryHistoryEntry>(query.data);
  return (
    <section className="space-y-[var(--space-4)]">
      {query.isLoading ? (
        <EdgeLoadingState label="Loading history…" />
      ) : query.isError ? (
        <EdgeErrorState
          description={registryErrMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : list.items.length === 0 ? (
        <EdgeEmptyState
          title="No registry history"
          description="Lifecycle transitions and mutations will appear here."
        />
      ) : (
        <>
          <RegistryTableShell
            headers={[
              "When",
              "Resource",
              "Action",
              "From → To",
              "Actor",
              "Reason",
            ]}
          >
            {list.items.map((row) => (
              <tr
                key={row.id}
                className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
              >
                <td className="px-3 py-2 type-xs">
                  {formatRegistryDate(row.createdAt)}
                </td>
                <td className="px-3 py-2 type-xs">
                  {row.resourceType}
                  <br />
                  <span className="font-mono">{row.resourceId.slice(0, 8)}…</span>
                </td>
                <td className="px-3 py-2">{row.action}</td>
                <td className="px-3 py-2 type-xs">
                  {row.fromStatus ?? "—"} → {row.toStatus ?? "—"}
                </td>
                <td className="px-3 py-2 font-mono type-xs">
                  {row.actorId.slice(0, 8)}…
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                  {row.reason ?? "—"}
                </td>
              </tr>
            ))}
          </RegistryTableShell>
          <RegistryPagination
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
