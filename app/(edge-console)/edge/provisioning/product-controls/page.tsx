"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { fieldControlClass } from "@/components/ui/field-control";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  ProductControlCountCard,
  ProductControlEmpty,
  ProductControlError,
  ProductControlFilters,
  ProductControlForbidden,
  ProductControlLoading,
  ProductControlPagination,
  ProductControlStatusBadge,
  ProductControlTableShell,
  formatProductControlDate,
  shortId,
} from "@/components/edge/product-control/shared";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { edgeApi } from "@/lib/api/edge";
import {
  CONTROL_EXCHANGE_STATUS_OPTIONS,
  CREDENTIAL_BINDING_STATUS_OPTIONS,
  PRODUCT_CONTROL_AUTH_PROFILE_OPTIONS,
  PRODUCT_CONTROL_ENDPOINT_STATUS_OPTIONS,
  aggregateOverviewCounts,
  emptyOverviewCounts,
  productControlApi,
  productControlErrMessage,
  redactSecretRef,
  unwrapProductControlList,
} from "@/lib/edge/product-control";
import { unwrapRegistryList } from "@/lib/edge/registry";
import {
  hasAnyEdgePermission,
  hasEdgePermission,
} from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  ControlExchangeRecord,
  CredentialBindingRecord,
  ProductControlEndpointRecord,
} from "@/types/edge-product-control";
import type {
  ProductPlatform,
  ProductRegistryRecord,
  RuntimeEnvironment,
} from "@/types/edge-registry";

type TabId = "overview" | "endpoints" | "exchanges" | "credentials";

/** Product Control is the Edge hub for Business Backend control-plane ops. */

const TABS: { id: TabId; label: string; permissions: string[] }[] = [
  {
    id: "overview",
    label: "Vue d’ensemble",
    permissions: ["platform:product_control:read"],
  },
  {
    id: "endpoints",
    label: "Endpoints",
    permissions: ["platform:product_control:read"],
  },
  {
    id: "exchanges",
    label: "Échanges",
    permissions: ["platform:product_control:read"],
  },
  {
    id: "credentials",
    label: "Identifiants",
    permissions: ["platform:product_control:read"],
  },
];

const LIMIT = 20;

const PC_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const PC_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["overview"] },
  { title: "Plan de contrôle", itemIds: ["endpoints", "exchanges"] },
  { title: "Identifiants", itemIds: ["credentials"] },
];

export default function ProductControlPage() {
  return (
    <Suspense fallback={<ProductControlLoading />}>
      <ProductControlStudio />
    </Suspense>
  );
}

function ProductControlStudio() {
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const queryClient = useQueryClient();

  const canReadAny = useMemo(
    () => TABS.some((t) => hasAnyEdgePermission(permissions, t.permissions)),
    [permissions],
  );

  const [tab, setTab] = useStudioSectionParam<TabId>("overview", PC_SECTION_IDS);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [endpointOpen, setEndpointOpen] = useState(false);

  const [endpointForm, setEndpointForm] = useState({
    productRegistryId: "",
    platformId: "",
    environmentId: "",
    code: "",
    baseUrl: "",
    contractVersion: "",
    authProfile: "OAUTH2_CC",
    credentialRef: "",
  });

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
  }, [permissions, tab]);

  const canManage = hasEdgePermission(
    permissions,
    "platform:product_control:manage",
  );
  const canReconcile = hasEdgePermission(
    permissions,
    "platform:product_control:reconcile",
  );
  const resetOffset = () => setOffset(0);

  const endpointsQuery = useQuery({
    queryKey: ["edge", "product-control", "endpoints", { q, status, offset, tab }],
    queryFn: () =>
      productControlApi.listEndpoints({
        q: q || undefined,
        status: status || undefined,
        limit: tab === "overview" ? 100 : LIMIT,
        offset: tab === "overview" ? 0 : offset,
      }),
    enabled:
      canReadAny &&
      (tab === "overview" || tab === "endpoints") &&
      hasEdgePermission(permissions, "platform:product_control:read"),
  });

  const exchangesQuery = useQuery({
    queryKey: ["edge", "product-control", "exchanges", { q, status, offset, tab }],
    queryFn: () =>
      productControlApi.listExchanges({
        q: q || undefined,
        status: status || undefined,
        limit: tab === "overview" ? 100 : LIMIT,
        offset: tab === "overview" ? 0 : offset,
      }),
    enabled:
      canReadAny &&
      (tab === "overview" || tab === "exchanges") &&
      hasEdgePermission(permissions, "platform:product_control:read"),
  });

  const credentialsQuery = useQuery({
    queryKey: [
      "edge",
      "product-control",
      "credentials",
      { q, status, offset },
    ],
    queryFn: () =>
      productControlApi.listCredentials({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "credentials" &&
      hasEdgePermission(permissions, "platform:product_control:read"),
  });

  const registryProductsQuery = useQuery({
    queryKey: ["edge", "registry", "products", "product-control-form"],
    queryFn: () => edgeApi.listRegistryProducts({ limit: 100, offset: 0 }),
    enabled: canManage && tab === "endpoints",
    retry: false,
  });

  const platformsQuery = useQuery({
    queryKey: ["edge", "registry", "platforms", "product-control-form"],
    queryFn: () => edgeApi.listRegistryPlatforms({ limit: 100, offset: 0 }),
    enabled: canManage && tab === "endpoints",
    retry: false,
  });

  const environmentsQuery = useQuery({
    queryKey: [
      "edge",
      "registry",
      "environments",
      endpointForm.platformId,
      "product-control-form",
    ],
    queryFn: () =>
      edgeApi.listRegistryEnvironments({
        limit: 100,
        offset: 0,
        platformId: endpointForm.platformId || undefined,
      }),
    enabled: canManage && tab === "endpoints" && Boolean(endpointForm.platformId),
    retry: false,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["edge", "product-control"],
    });
  };

  const createEndpoint = useMutation({
    mutationFn: () => {
      const product = unwrapRegistryList<ProductRegistryRecord>(
        registryProductsQuery.data,
      ).items.find((p) => p.id === endpointForm.productRegistryId);
      if (!product) {
        throw new Error("Sélectionnez une verticale dans le registre");
      }
      return productControlApi.createEndpoint({
        productRegistryId: product.id,
        productId: product.productId,
        platformId: endpointForm.platformId,
        environmentId: endpointForm.environmentId || null,
        code: endpointForm.code.trim(),
        baseUrl: endpointForm.baseUrl.trim(),
        contractVersion: endpointForm.contractVersion.trim(),
        authProfile: endpointForm.authProfile,
        credentialRef: endpointForm.credentialRef.trim(),
      });
    },
    onSuccess: async () => {
      setFormError(null);
      setEndpointForm({
        productRegistryId: "",
        platformId: "",
        environmentId: "",
        code: "",
        baseUrl: "",
        contractVersion: "",
        authProfile: "OAUTH2_CC",
        credentialRef: "",
      });
      setEndpointOpen(false);
      await invalidate();
    },
    onError: (err) => setFormError(productControlErrMessage(err)),
  });

  const reconcile = useMutation({
    mutationFn: (id: string) => productControlApi.reconcileExchange(id),
    onSuccess: async () => {
      setFormError(null);
      await invalidate();
    },
    onError: (err) => setFormError(productControlErrMessage(err)),
  });

  const endpoints = unwrapProductControlList<ProductControlEndpointRecord>(
    endpointsQuery.data,
  );
  const exchanges = unwrapProductControlList<ControlExchangeRecord>(
    exchangesQuery.data,
  );
  const credentials = unwrapProductControlList<CredentialBindingRecord>(
    credentialsQuery.data,
  );
  const registryProducts = unwrapRegistryList<ProductRegistryRecord>(
    registryProductsQuery.data,
  ).items;
  const platforms = unwrapRegistryList<ProductPlatform>(platformsQuery.data)
    .items;
  const environments = unwrapRegistryList<RuntimeEnvironment>(
    environmentsQuery.data,
  ).items;

  const overview = useMemo(() => {
    if (tab !== "overview") return emptyOverviewCounts();
    return aggregateOverviewCounts(endpoints.items, exchanges.items);
  }, [tab, endpoints.items, exchanges.items]);

  const onCreateEndpoint = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    createEndpoint.mutate();
  };

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return PC_STUDIO_GROUPS.map((g) => ({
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

  if (platformLoading) return <ProductControlLoading />;
  if (!canReadAny) {
    return (
      <ProductControlForbidden description="Vous n’avez pas la permission d’accéder au contrôle des verticales." />
    );
  }

  const activeQuery =
    tab === "endpoints"
      ? endpointsQuery
      : tab === "exchanges"
        ? exchangesQuery
        : tab === "credentials"
          ? credentialsQuery
          : null;

  return (
    <EdgeStudioShell
      title="Espace BB · Contrôle des verticales"
      description="Pilotez les backends métier : endpoints, contrôles de connexion, échanges et identifiants. Les secrets ne sont jamais affichés."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => {
        setTab(id as TabId);
        setQ("");
        setStatus("");
        setOffset(0);
        setFormError(null);
      }}
      actions={
        formError ? (
          <p className="type-sm text-[var(--danger)]" role="alert">
            {formError}
          </p>
        ) : (
          <div className="flex flex-wrap gap-[var(--space-2)] type-sm">
            <Link
              href="/edge/backends"
              className="font-semibold text-[var(--primary)]"
            >
              Backends métier
            </Link>
            <Link
              href="/edge/catalog"
              className="font-semibold text-[var(--primary)]"
            >
              Catalogue
            </Link>
          </div>
        )
      }
    >
      {tab === "overview" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Vue d’ensemble">
          {endpointsQuery.isLoading || exchangesQuery.isLoading ? (
            <ProductControlLoading label="Chargement de la vue d’ensemble…" />
          ) : endpointsQuery.isError ? (
            <ProductControlError
              description={productControlErrMessage(endpointsQuery.error)}
              onRetry={() => void endpointsQuery.refetch()}
            />
          ) : (
            <>
              <div className="grid gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-3">
                <ProductControlCountCard
                  label="Endpoints"
                  count={overview.endpoints}
                />
                <ProductControlCountCard label="Actif" count={overview.active} />
                <ProductControlCountCard
                  label="Dégradés / indisponibles"
                  count={overview.degraded}
                />
                <ProductControlCountCard
                  label="En quarantaine / révoqués"
                  count={overview.quarantined}
                />
                <ProductControlCountCard
                  label="Échanges en échec"
                  count={overview.failedExchanges}
                />
                <ProductControlCountCard
                  label="Rapprochement requis"
                  count={overview.reconciliationRequired}
                />
              </div>

              <div className="space-y-[var(--space-3)]">
                <h2 className="type-sm font-semibold">Endpoints récents</h2>
                {endpoints.items.length === 0 ? (
                  <ProductControlEmpty
                    title="Aucun endpoint"
                    description="Enregistrez un endpoint de contrôle de verticale pour démarrer l’intégration."
                  />
                ) : (
                  <ProductControlTableShell
                    headers={[
                      "Code",
                      "Statut",
                      "Contrat",
                      "Négociation",
                      "Santé",
                      "",
                    ]}
                  >
                    {endpoints.items.slice(0, 8).map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-[var(--border)]"
                      >
                        <td className="px-3 py-2 font-mono type-xs">
                          {row.code}
                        </td>
                        <td className="px-3 py-2">
                          <ProductControlStatusBadge status={row.status} />
                        </td>
                        <td className="px-3 py-2">{row.contractVersion}</td>
                        <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                          {row.lastHandshakeStatus ?? "—"}
                        </td>
                        <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                          {row.lastHealthStatus ?? "—"}
                        </td>
                        <td className="px-3 py-2">
                          <Link
                            href={`/edge/provisioning/product-controls/endpoints/${row.id}`}
                            className="text-[var(--primary)] underline"
                          >
                            Ouvrir
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </ProductControlTableShell>
                )}
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "endpoints" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Endpoints">
          <ProductControlFilters
            q={q}
            status={status}
            statusOptions={PRODUCT_CONTROL_ENDPOINT_STATUS_OPTIONS}
            onQChange={(value) => {
              setQ(value);
              resetOffset();
            }}
            onStatusChange={(value) => {
              setStatus(value);
              resetOffset();
            }}
            searchLabel="Rechercher des endpoints"
          />

          <EdgePermissionGate permission="platform:product_control:manage">
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
              <p className="type-sm font-semibold">Enregistrer l’endpoint</p>
              <p className="type-xs text-[var(--text-muted)]">
                Sélectionnez le produit, la plateforme et l’environnement dans le registre. Utilisez une référence d’identifiant opaque — ne collez jamais de secret.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setEndpointOpen(true);
                }}
                data-testid="create-endpoint-open"
              >
                Créer un endpoint
              </Button>
            </div>
          </EdgePermissionGate>

          {endpointsQuery.isLoading ? (
            <ProductControlLoading label="Chargement des endpoints…" />
          ) : endpointsQuery.isError ? (
            <ProductControlError
              description={productControlErrMessage(endpointsQuery.error)}
              onRetry={() => void endpointsQuery.refetch()}
            />
          ) : endpoints.items.length === 0 ? (
            <ProductControlEmpty
              title="Aucun endpoint"
              description="Aucun endpoint de contrôle de verticale ne correspond aux filtres actuels."
            />
          ) : (
            <>
              <ProductControlTableShell
                headers={[
                  "Code",
                  "Statut",
                  "Verticale",
                  "Plateforme",
                  "Contrat",
                  "Mis à jour",
                  "",
                ]}
              >
                {endpoints.items.map((row) => (
                  <tr key={row.id} className="border-t border-[var(--border)]">
                    <td className="px-3 py-2 font-mono type-xs">{row.code}</td>
                    <td className="px-3 py-2">
                      <ProductControlStatusBadge status={row.status} />
                    </td>
                    <td className="px-3 py-2 font-mono type-xs">
                      {shortId(row.productId)}
                    </td>
                    <td className="px-3 py-2 font-mono type-xs">
                      {shortId(row.platformId)}
                    </td>
                    <td className="px-3 py-2">{row.contractVersion}</td>
                    <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                      {formatProductControlDate(row.updatedAt)}
                    </td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/edge/provisioning/product-controls/endpoints/${row.id}`}
                        className="text-[var(--primary)] underline"
                      >
                        Détails
                      </Link>
                    </td>
                  </tr>
                ))}
              </ProductControlTableShell>
              <ProductControlPagination
                offset={offset}
                limit={LIMIT}
                total={endpoints.total}
                onOffsetChange={setOffset}
              />
            </>
          )}
        </section>
      ) : null}

      {tab === "exchanges" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Échanges">
          <ProductControlFilters
            q={q}
            status={status}
            statusOptions={CONTROL_EXCHANGE_STATUS_OPTIONS}
            onQChange={(value) => {
              setQ(value);
              resetOffset();
            }}
            onStatusChange={(value) => {
              setStatus(value);
              resetOffset();
            }}
            searchLabel="Rechercher des échanges"
          />

          {exchangesQuery.isLoading ? (
            <ProductControlLoading label="Chargement des échanges…" />
          ) : exchangesQuery.isError ? (
            <ProductControlError
              description={productControlErrMessage(exchangesQuery.error)}
              onRetry={() => void exchangesQuery.refetch()}
            />
          ) : exchanges.items.length === 0 ? (
            <ProductControlEmpty
              title="Aucun échange"
              description="Les échanges de contrôle apparaîtront ici après les opérations de négociation, de découverte ou de santé."
            />
          ) : (
            <>
              <ProductControlTableShell
                headers={[
                  "Opération",
                  "Statut",
                  "Rapprochement",
                  "Tentatives",
                  "Mis à jour",
                  "",
                ]}
              >
                {exchanges.items.map((row) => (
                  <tr key={row.id} className="border-t border-[var(--border)]">
                    <td className="px-3 py-2 font-mono type-xs">
                      {row.operationCode}
                    </td>
                    <td className="px-3 py-2">
                      <ProductControlStatusBadge status={row.status} />
                    </td>
                    <td className="px-3 py-2">
                      <ProductControlStatusBadge
                        status={String(row.reconciliationStatus)}
                      />
                    </td>
                    <td className="px-3 py-2 tabular-nums">{row.attemptCount}</td>
                    <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                      {formatProductControlDate(row.updatedAt)}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/edge/provisioning/product-controls/exchanges/${row.id}`}
                          className="text-[var(--primary)] underline"
                        >
                          Détails
                        </Link>
                        {canReconcile &&
                        (row.status === "UNKNOWN_OUTCOME" ||
                          row.status === "RECONCILIATION_REQUIRED" ||
                          row.reconciliationStatus === "REQUIRED") ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={reconcile.isPending}
                            onClick={() => reconcile.mutate(row.id)}
                          >
                            Rapprocher
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </ProductControlTableShell>
              <ProductControlPagination
                offset={offset}
                limit={LIMIT}
                total={exchanges.total}
                onOffsetChange={setOffset}
              />
            </>
          )}
        </section>
      ) : null}

      {tab === "credentials" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Identifiants">
          <ProductControlFilters
            q={q}
            status={status}
            statusOptions={CREDENTIAL_BINDING_STATUS_OPTIONS}
            onQChange={(value) => {
              setQ(value);
              resetOffset();
            }}
            onStatusChange={(value) => {
              setStatus(value);
              resetOffset();
            }}
            searchLabel="Rechercher des identifiants"
          />
          <p className="type-xs text-[var(--text-muted)]">
            Seules des références d’identifiants opaques sont affichées. L’API ne renvoie jamais de secret.
          </p>

          {credentialsQuery.isLoading ? (
            <ProductControlLoading label="Chargement des identifiants…" />
          ) : credentialsQuery.isError ? (
            <ProductControlError
              description={productControlErrMessage(credentialsQuery.error)}
              onRetry={() => void credentialsQuery.refetch()}
            />
          ) : credentials.items.length === 0 ? (
            <ProductControlEmpty
              title="Aucune liaison d’identifiant"
              description="Les liaisons d’identifiants apparaissent lorsque des endpoints sont enregistrés avec une référence d’identifiant."
            />
          ) : (
            <>
              <ProductControlTableShell
                headers={[
                  "Endpoint",
                  "Profil d’authentification",
                  "Réf. d’identifiant",
                  "Statut",
                  "Lié",
                ]}
              >
                {credentials.items.map((row) => (
                  <tr key={row.id} className="border-t border-[var(--border)]">
                    <td className="px-3 py-2">
                      <Link
                        href={`/edge/provisioning/product-controls/endpoints/${row.endpointId}`}
                        className="font-mono type-xs text-[var(--primary)] underline"
                      >
                        {shortId(row.endpointId)}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{row.authProfile}</td>
                    <td className="px-3 py-2 font-mono type-xs">
                      {redactSecretRef(row.credentialRef)}
                    </td>
                    <td className="px-3 py-2">
                      <ProductControlStatusBadge status={row.status} />
                    </td>
                    <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                      {formatProductControlDate(row.boundAt)}
                    </td>
                  </tr>
                ))}
              </ProductControlTableShell>
              <ProductControlPagination
                offset={offset}
                limit={LIMIT}
                total={credentials.total}
                onOffsetChange={setOffset}
              />
            </>
          )}
        </section>
      ) : null}

      {activeQuery?.isFetching && !activeQuery.isLoading ? (
        <p className="type-xs text-[var(--text-muted)]">Actualisation…</p>
      ) : null}
      {/* Modal form lives outside the section conditionals so submission
          states survive section changes (cf. administrators studio). */}
      <EdgePermissionGate permission="platform:product_control:manage">
        <EdgeFormModal
          open={endpointOpen}
          onOpenChange={setEndpointOpen}
          title="Enregistrer l’endpoint"
          onSubmit={onCreateEndpoint}
          submitting={createEndpoint.isPending}
          submitLabel="Enregistrer"
          error={formError}
          size="lg"
          testId="create-endpoint-form"
          validateStep={(index) => {
            if (
              index === 0 &&
              (!endpointForm.productRegistryId || !endpointForm.platformId)
            ) {
              return "La verticale et la plateforme sont obligatoires.";
            }
            if (
              index === 1 &&
              (!endpointForm.code.trim() ||
                !endpointForm.baseUrl.trim() ||
                !endpointForm.contractVersion.trim())
            ) {
              return "Le code, l’URL de base et la version du contrat sont obligatoires.";
            }
            return true;
          }}
          steps={[
            {
              id: "registry",
              label: "Registre",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <Select
                    className={fieldControlClass}
                    required
                    value={endpointForm.productRegistryId}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        productRegistryId: e.target.value,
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
                    value={endpointForm.platformId}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        platformId: e.target.value,
                        environmentId: "",
                      }))
                    }
                    aria-label="Plateforme"
                  >
                    <option value="">Plateforme…</option>
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    className={fieldControlClass}
                    value={endpointForm.environmentId}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        environmentId: e.target.value,
                      }))
                    }
                    aria-label="Environnement"
                  >
                    <option value="">Environnement (facultatif)…</option>
                    {environments.map((env) => (
                      <option key={env.id} value={env.id}>
                        {env.code} — {env.name}
                      </option>
                    ))}
                  </Select>
                </div>
              ),
            },
            {
              id: "endpoint",
              label: "Endpoint",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Code de l’endpoint"
                    value={endpointForm.code}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        code: e.target.value,
                      }))
                    }
                    aria-label="Code de l’endpoint"
                  />
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="https://example.com"
                    value={endpointForm.baseUrl}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        baseUrl: e.target.value,
                      }))
                    }
                    aria-label="URL de base"
                  />
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Version du contrat"
                    value={endpointForm.contractVersion}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        contractVersion: e.target.value,
                      }))
                    }
                    aria-label="Version du contrat"
                  />
                </div>
              ),
            },
            {
              id: "security",
              label: "Sécurité",
              content: (
                <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                  <Select
                    className={fieldControlClass}
                    required
                    value={endpointForm.authProfile}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        authProfile: e.target.value,
                      }))
                    }
                    aria-label="Profil d’authentification"
                  >
                    {PRODUCT_CONTROL_AUTH_PROFILE_OPTIONS.map((profile) => (
                      <option key={profile} value={profile}>
                        {profile}
                      </option>
                    ))}
                  </Select>
                  <input
                    className={fieldControlClass}
                    required
                    placeholder="Référence d’identifiant (opaque)"
                    value={endpointForm.credentialRef}
                    onChange={(e) =>
                      setEndpointForm((prev) => ({
                        ...prev,
                        credentialRef: e.target.value,
                      }))
                    }
                    aria-label="Référence d’identifiant"
                    autoComplete="off"
                  />
                </div>
              ),
            },
          ]}
        />
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}
