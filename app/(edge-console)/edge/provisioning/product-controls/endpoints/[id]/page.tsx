"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import {
  ProductControlEmpty,
  ProductControlError,
  ProductControlForbidden,
  ProductControlInfoCard,
  ProductControlLoading,
  ProductControlRow,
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
import {
  canMutateEndpoint,
  productControlApi,
  productControlErrMessage,
  redactProductControlMetadata,
  redactSecretRef,
  unwrapEdgeData,
  unwrapProductControlList,
} from "@/lib/edge/product-control";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  ControlExchangeRecord,
  NegotiatedContractRecord,
  ProductControlCapabilityRecord,
  ProductControlEndpointRecord,
  ProductControlHealthCheckRecord,
  ProductControlHistoryEntry,
} from "@/types/edge-product-control";

function unwrapArrayOrList<T>(payload: unknown): T[] {
  const raw = unwrapEdgeData<T[] | { items?: T[] }>(payload);
  if (Array.isArray(raw)) return raw;
  return raw?.items ?? [];
}

type SectionId =
  | "overview"
  | "contracts"
  | "capabilities"
  | "health"
  | "exchanges"
  | "history";

const ENDPOINT_SECTION_IDS: readonly SectionId[] = [
  "overview",
  "contracts",
  "capabilities",
  "health",
  "exchanges",
  "history",
];

const ENDPOINT_STUDIO_GROUPS: StudioSectionGroup[] = [
  { title: "Endpoint", items: [{ id: "overview", label: "Vue d’ensemble" }] },
  {
    title: "Contrat",
    items: [
      { id: "contracts", label: "Contrats" },
      { id: "capabilities", label: "Capacités" },
    ],
  },
  {
    title: "Opérations",
    items: [
      { id: "health", label: "Contrôles de santé" },
      { id: "exchanges", label: "Échanges" },
    ],
  },
  { title: "Gouvernance", items: [{ id: "history", label: "Historique" }] },
];

export default function ProductControlEndpointDetailPage() {
  return (
    <Suspense fallback={<ProductControlLoading label="Chargement de l’espace endpoint…" />}>
      <ProductControlEndpointDetailStudio />
    </Suspense>
  );
}

function ProductControlEndpointDetailStudio() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [section, setSection] = useStudioSectionParam<SectionId>(
    "overview",
    ENDPOINT_SECTION_IDS,
  );
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [quarantineReason, setQuarantineReason] = useState("");

  const canRead = hasEdgePermission(
    permissions,
    "platform:product_control:read",
  );
  const canValidate = hasEdgePermission(
    permissions,
    "platform:product_control:validate",
  );
  const canHandshake = hasEdgePermission(
    permissions,
    "platform:product_control:handshake",
  );
  const canDiscover = hasEdgePermission(
    permissions,
    "platform:product_control:discover",
  );
  const canHealth = hasEdgePermission(
    permissions,
    "platform:product_control:health",
  );
  const canQuarantine = hasEdgePermission(
    permissions,
    "platform:product_control:quarantine",
  );
  const canHistory = hasEdgePermission(
    permissions,
    "platform:product_control:history:read",
  );

  const endpointQuery = useQuery({
    queryKey: ["edge", "product-control", "endpoints", id],
    queryFn: () => productControlApi.getEndpoint(id),
    enabled: Boolean(id) && canRead,
  });

  const contractsQuery = useQuery({
    queryKey: ["edge", "product-control", "endpoints", id, "contracts"],
    queryFn: () => productControlApi.listEndpointContracts(id),
    enabled: Boolean(id) && canRead,
    retry: false,
  });

  const capabilitiesQuery = useQuery({
    queryKey: ["edge", "product-control", "endpoints", id, "capabilities"],
    queryFn: () => productControlApi.listEndpointCapabilities(id),
    enabled: Boolean(id) && canRead,
    retry: false,
  });

  const exchangesQuery = useQuery({
    queryKey: ["edge", "product-control", "endpoints", id, "exchanges"],
    queryFn: () =>
      productControlApi.listEndpointExchanges(id, { limit: 20, offset: 0 }),
    enabled: Boolean(id) && canRead,
  });

  const healthQuery = useQuery({
    queryKey: ["edge", "product-control", "endpoints", id, "health-checks"],
    queryFn: () =>
      productControlApi.listEndpointHealthChecks(id, { limit: 10, offset: 0 }),
    enabled: Boolean(id) && canRead,
    retry: false,
  });

  const historyQuery = useQuery({
    queryKey: ["edge", "product-control", "endpoints", id, "history"],
    queryFn: () =>
      productControlApi.listEndpointHistory(id, { limit: 20, offset: 0 }),
    enabled: Boolean(id) && canHistory,
    retry: false,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["edge", "product-control"],
    });
  };

  const runAction = useMutation({
    mutationFn: async (
      action:
        | "validate"
        | "handshake"
        | "discoverContract"
        | "discoverCapabilities"
        | "health"
        | "quarantine",
    ) => {
      switch (action) {
        case "validate":
          return productControlApi.validateEndpoint(id);
        case "handshake":
          return productControlApi.handshake(id);
        case "discoverContract":
          return productControlApi.discoverContract(id);
        case "discoverCapabilities":
          return productControlApi.discoverCapabilities(id);
        case "health":
          return productControlApi.healthCheck(id);
        case "quarantine":
          return productControlApi.quarantine(id, {
            reason: quarantineReason.trim() || "Mis en quarantaine depuis la console",
          });
      }
    },
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
    },
    onError: (err) => setActionError(productControlErrMessage(err)),
  });

  const endpoint = unwrapEdgeData<ProductControlEndpointRecord>(
    endpointQuery.data,
  );
  const contracts = contractsQuery.isError
    ? []
    : unwrapArrayOrList<NegotiatedContractRecord>(contractsQuery.data);
  const capabilities = capabilitiesQuery.isError
    ? []
    : unwrapArrayOrList<ProductControlCapabilityRecord>(capabilitiesQuery.data);
  const exchanges = unwrapProductControlList<ControlExchangeRecord>(
    exchangesQuery.data,
  );
  const healthChecks = healthQuery.isError
    ? []
    : unwrapArrayOrList<ProductControlHealthCheckRecord>(healthQuery.data);
  const history = canHistory
    ? unwrapProductControlList<ProductControlHistoryEntry>(historyQuery.data)
    : { items: [], total: 0 };

  if (platformLoading) return <ProductControlLoading />;
  if (!canRead) {
    return (
      <ProductControlForbidden description="Vous n’avez pas la permission d’accéder à cet endpoint de contrôle de verticale." />
    );
  }
  if (endpointQuery.isLoading) {
    return <ProductControlLoading label="Chargement de l’endpoint…" />;
  }
  if (endpointQuery.isError) {
    return (
      <ProductControlError
        description={productControlErrMessage(endpointQuery.error)}
        onRetry={() => void endpointQuery.refetch()}
      />
    );
  }
  if (!endpoint) {
    return (
      <ProductControlEmpty
        title="Endpoint introuvable"
        description="Cet ID d’endpoint de contrôle de verticale n’a renvoyé aucun enregistrement."
      />
    );
  }

  const mutable = canMutateEndpoint(endpoint.status);
  const safeMeta = redactProductControlMetadata(endpoint.metadata);
  const busy = runAction.isPending;

  return (
    <div className="space-y-[var(--space-5)]">
      <p className="type-xs text-[var(--text-muted)]">
        <Link
          href="/edge/provisioning/product-controls"
          className="text-[var(--primary)] underline"
        >
          Contrôle des verticales
        </Link>
      </p>

      <EdgeStudioShell
        title={endpoint.code}
        description={endpoint.id}
        groups={ENDPOINT_STUDIO_GROUPS}
        section={section}
        onSectionChange={(next) => setSection(next as SectionId)}
        testId="edge-endpoint-detail-studio"
        actions={<ProductControlStatusBadge status={endpoint.status} />}
      >
      {actionError ? (
        <p className="type-sm text-[var(--danger)]" role="alert">
          {actionError}
        </p>
      ) : null}

      {!mutable ? (
        <p className="type-sm text-[var(--warning)]" role="status">
          Cet endpoint est {endpoint.status}. Les mutations de contrôle sont bloquées.
        </p>
      ) : null}

      {section === "overview" ? (
        <>
      <div className="flex flex-wrap gap-[var(--space-2)]">
        {canValidate ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy || !mutable}
            onClick={() => runAction.mutate("validate")}
          >
            Valider
          </Button>
        ) : null}
        {canHandshake ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy || !mutable}
            onClick={() => runAction.mutate("handshake")}
          >
            Négociation
          </Button>
        ) : null}
        {canDiscover ? (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={busy || !mutable}
              onClick={() => runAction.mutate("discoverContract")}
            >
              Découvrir le contrat
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy || !mutable}
              onClick={() => runAction.mutate("discoverCapabilities")}
            >
              Découvrir les capacités
            </Button>
          </>
        ) : null}
        {canHealth ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy || !mutable}
            onClick={() => runAction.mutate("health")}
          >
            Contrôle de santé
          </Button>
        ) : null}
      </div>

      {canQuarantine && mutable ? (
        <div className="flex flex-wrap items-end gap-[var(--space-2)]">
          <input
            className={fieldControlClass}
            placeholder="Motif de la quarantaine"
            value={quarantineReason}
            onChange={(e) => setQuarantineReason(e.target.value)}
            aria-label="Motif de la quarantaine"
          />
          <Button
            type="button"
            variant="danger"
            disabled={busy || !quarantineReason.trim()}
            onClick={() => runAction.mutate("quarantine")}
          >
            Quarantaine
          </Button>
        </div>
      ) : null}

      <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
        <ProductControlInfoCard title="Identité">
          <ProductControlRow label="Code" value={endpoint.code} />
          <ProductControlRow
            label="Registre des verticales"
            value={shortId(endpoint.productRegistryId)}
            mono
          />
          <ProductControlRow
            label="Verticale"
            value={shortId(endpoint.productId)}
            mono
          />
          <ProductControlRow
            label="Plateforme"
            value={shortId(endpoint.platformId)}
            mono
          />
          <ProductControlRow
            label="Environnement"
            value={shortId(endpoint.environmentId)}
            mono
          />
          <ProductControlRow label="URL de base" value={endpoint.baseUrl} mono />
          <ProductControlRow
            label="Version d’API"
            value={endpoint.apiVersion}
          />
          <ProductControlRow
            label="Version du contrat"
            value={endpoint.contractVersion}
          />
          <ProductControlRow
            label="Profil d’authentification"
            value={endpoint.authProfile}
          />
          <ProductControlRow
            label="Réf. d’identifiant"
            value={redactSecretRef(endpoint.credentialRef)}
            mono
          />
          <ProductControlRow
            label="Source de l’enregistrement"
            value={endpoint.registrationSource}
          />
        </ProductControlInfoCard>

        <ProductControlInfoCard title="Santé et négociation">
          <ProductControlRow
            label="Dernière négociation"
            value={formatProductControlDate(endpoint.lastHandshakeAt)}
          />
          <ProductControlRow
            label="Statut de négociation"
            value={endpoint.lastHandshakeStatus ?? "—"}
          />
          <ProductControlRow
            label="Erreur de négociation"
            value={endpoint.lastHandshakeError ?? "—"}
          />
          <ProductControlRow
            label="Dernier contrôle de santé"
            value={formatProductControlDate(endpoint.lastHealthCheckAt)}
          />
          <ProductControlRow
            label="État de santé"
            value={endpoint.lastHealthStatus ?? "—"}
          />
          <ProductControlRow
            label="Empreinte du contrat"
            value={endpoint.contractFingerprint ?? "—"}
            mono
          />
          <ProductControlRow
            label="Empreinte d’identité"
            value={endpoint.identityFingerprint ?? "—"}
            mono
          />
          <ProductControlRow
            label="Mis à jour"
            value={formatProductControlDate(endpoint.updatedAt)}
          />
        </ProductControlInfoCard>
      </div>

      <ProductControlInfoCard title="Métadonnées (masquées)">
        <pre className="overflow-x-auto whitespace-pre-wrap font-mono type-xs text-[var(--text-secondary)]">
          {JSON.stringify(safeMeta, null, 2)}
        </pre>
      </ProductControlInfoCard>
        </>
      ) : null}

      {section === "contracts" ? (
      <section className="space-y-[var(--space-3)]" aria-label="Contrats négociés">
        <h2 className="type-sm font-semibold">Contrats négociés</h2>
        {contracts.length === 0 ? (
          <ProductControlEmpty
            title="Aucun contrat négocié"
            description="Lancez « Découvrir le contrat » pour capturer un instantané de compatibilité."
          />
        ) : (
          <ProductControlTableShell
            headers={["Version", "Statut", "Empreinte", "Découvert"]}
          >
            {contracts.map((row) => (
              <tr key={row.id} className="border-t border-[var(--border)]">
                <td className="px-3 py-2">{row.contractVersion}</td>
                <td className="px-3 py-2">
                  <ProductControlStatusBadge status={String(row.status)} />
                </td>
                <td className="px-3 py-2 font-mono type-xs">
                  {shortId(row.fingerprint)}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                  {formatProductControlDate(row.discoveredAt)}
                </td>
              </tr>
            ))}
          </ProductControlTableShell>
        )}
      </section>
      ) : null}

      {section === "capabilities" ? (
      <section className="space-y-[var(--space-3)]" aria-label="Capacités">
        <h2 className="type-sm font-semibold">Capacités</h2>
        {capabilities.length === 0 ? (
          <ProductControlEmpty
            title="Aucune capacité"
            description="Lancez « Découvrir les capacités » pour lister les capacités déclarées de la verticale."
          />
        ) : (
          <ProductControlTableShell headers={["Capacité", "Déclaré"]}>
            {capabilities.map((row) => (
              <tr key={row.id} className="border-t border-[var(--border)]">
                <td className="px-3 py-2 font-mono type-xs">
                  {row.capabilityCode}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                  {formatProductControlDate(row.declaredAt)}
                </td>
              </tr>
            ))}
          </ProductControlTableShell>
        )}
      </section>
      ) : null}

      {section === "health" ? (
      <section className="space-y-[var(--space-3)]" aria-label="Contrôles de santé récents">
        <h2 className="type-sm font-semibold">Contrôles de santé récents</h2>
        {healthChecks.length === 0 ? (
          <ProductControlEmpty
            title="Aucun contrôle de santé"
            description="Lancez un contrôle de santé pour consigner les résultats de connectivité."
          />
        ) : (
          <ProductControlTableShell
            headers={["Résultat", "Latence", "HTTP", "Vérifié"]}
          >
            {healthChecks.map((row) => (
              <tr key={row.id} className="border-t border-[var(--border)]">
                <td className="px-3 py-2">
                  <ProductControlStatusBadge status={String(row.result)} />
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {row.latencyMs != null ? `${row.latencyMs} ms` : "—"}
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {row.httpStatus ?? "—"}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                  {formatProductControlDate(row.checkedAt)}
                </td>
              </tr>
            ))}
          </ProductControlTableShell>
        )}
      </section>
      ) : null}

      {section === "exchanges" ? (
      <section className="space-y-[var(--space-3)]" aria-label="Échanges de l’endpoint">
        <h2 className="type-sm font-semibold">Échanges récents</h2>
        {exchangesQuery.isLoading ? (
          <ProductControlLoading label="Chargement des échanges…" />
        ) : exchanges.items.length === 0 ? (
          <ProductControlEmpty
            title="Aucun échange"
            description="Les échanges apparaissent après des opérations de contrôle sur cet endpoint."
          />
        ) : (
          <ProductControlTableShell
            headers={["Opération", "Statut", "Tentatives", "Mis à jour", ""]}
          >
            {exchanges.items.map((row) => (
              <tr key={row.id} className="border-t border-[var(--border)]">
                <td className="px-3 py-2 font-mono type-xs">
                  {row.operationCode}
                </td>
                <td className="px-3 py-2">
                  <ProductControlStatusBadge status={row.status} />
                </td>
                <td className="px-3 py-2 tabular-nums">{row.attemptCount}</td>
                <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                  {formatProductControlDate(row.updatedAt)}
                </td>
                <td className="px-3 py-2">
                  <Link
                    href={`/edge/provisioning/product-controls/exchanges/${row.id}`}
                    className="text-[var(--primary)] underline"
                  >
                    Ouvrir
                  </Link>
                </td>
              </tr>
            ))}
          </ProductControlTableShell>
        )}
      </section>
      ) : null}

      {section === "history" ? (
      canHistory ? (
        <section className="space-y-[var(--space-3)]" aria-label="Historique">
          <h2 className="type-sm font-semibold">Historique</h2>
          {historyQuery.isLoading ? (
            <ProductControlLoading label="Chargement de l’historique…" />
          ) : history.items.length === 0 ? (
            <ProductControlEmpty
              title="Aucun historique"
              description="Les actions de cycle de vie apparaîtront dans cette piste d’audit."
            />
          ) : (
            <ProductControlTableShell
              headers={["Action", "Du", "Au", "Acteur", "Quand"]}
            >
              {history.items.map((row) => (
                <tr key={row.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2">{row.action}</td>
                  <td className="px-3 py-2 type-xs">{row.fromStatus ?? "—"}</td>
                  <td className="px-3 py-2 type-xs">{row.toStatus ?? "—"}</td>
                  <td className="px-3 py-2 type-xs">{row.actorId}</td>
                  <td className="px-3 py-2 type-xs text-[var(--text-muted)]">
                    {formatProductControlDate(row.createdAt)}
                  </td>
                </tr>
              ))}
            </ProductControlTableShell>
          )}
        </section>
      ) : null
      ) : null}
      </EdgeStudioShell>
    </div>
  );
}
