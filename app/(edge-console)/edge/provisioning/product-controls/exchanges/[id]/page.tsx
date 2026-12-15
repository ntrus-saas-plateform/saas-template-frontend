"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  ProductControlEmpty,
  ProductControlError,
  ProductControlForbidden,
  ProductControlInfoCard,
  ProductControlLoading,
  ProductControlRow,
  ProductControlStatusBadge,
  formatProductControlDate,
  shortId,
} from "@/components/edge/product-control/shared";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import {
  needsReconciliation,
  productControlApi,
  productControlErrMessage,
  redactProductControlMetadata,
  unwrapEdgeData,
} from "@/lib/edge/product-control";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { ControlExchangeRecord } from "@/types/edge-product-control";

type SectionId = "overview" | "payloads";

const EXCHANGE_SECTION_IDS: readonly SectionId[] = ["overview", "payloads"];

const EXCHANGE_STUDIO_GROUPS: StudioSectionGroup[] = [
  {
    title: "Échange",
    items: [
      { id: "overview", label: "Vue d’ensemble" },
      { id: "payloads", label: "Charges utiles" },
    ],
  },
];

export default function ProductControlExchangeDetailPage() {
  return (
    <Suspense fallback={<ProductControlLoading label="Chargement de l’espace échange…" />}>
      <ProductControlExchangeDetailStudio />
    </Suspense>
  );
}

function ProductControlExchangeDetailStudio() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [section, setSection] = useStudioSectionParam<SectionId>(
    "overview",
    EXCHANGE_SECTION_IDS,
  );
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const canRead = hasEdgePermission(
    permissions,
    "platform:product_control:read",
  );
  const canReconcile = hasEdgePermission(
    permissions,
    "platform:product_control:reconcile",
  );

  const exchangeQuery = useQuery({
    queryKey: ["edge", "product-control", "exchanges", id],
    queryFn: () => productControlApi.getExchange(id),
    enabled: Boolean(id) && canRead,
  });

  const reconcile = useMutation({
    mutationFn: () => productControlApi.reconcileExchange(id),
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "product-control"],
      });
    },
    onError: (err) => setActionError(productControlErrMessage(err)),
  });

  const exchange = unwrapEdgeData<ControlExchangeRecord>(exchangeQuery.data);

  if (platformLoading) return <ProductControlLoading />;
  if (!canRead) {
    return (
      <ProductControlForbidden description="Vous n’avez pas la permission d’accéder à cet échange de contrôle de verticale." />
    );
  }
  if (exchangeQuery.isLoading) {
    return <ProductControlLoading label="Chargement de l’échange…" />;
  }
  if (exchangeQuery.isError) {
    return (
      <ProductControlError
        description={productControlErrMessage(exchangeQuery.error)}
        onRetry={() => void exchangeQuery.refetch()}
      />
    );
  }
  if (!exchange) {
    return (
      <ProductControlEmpty
        title="Échange introuvable"
        description="Cet ID d’échange de contrôle n’a renvoyé aucun enregistrement."
      />
    );
  }

  const showReconcile =
    canReconcile &&
    needsReconciliation(
      String(exchange.status),
      String(exchange.reconciliationStatus),
    );

  const safeRequest = redactProductControlMetadata(exchange.requestPayload);
  const safeResponse = redactProductControlMetadata(exchange.responsePayload);
  const safeDiagnostics = redactProductControlMetadata(exchange.diagnostics);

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
        title="Échange de contrôle"
        description={exchange.id}
        groups={EXCHANGE_STUDIO_GROUPS}
        section={section}
        onSectionChange={(next) => setSection(next as SectionId)}
        testId="edge-exchange-detail-studio"
        actions={<ProductControlStatusBadge status={exchange.status} />}
      >
      {actionError ? (
        <p className="type-sm text-[var(--danger)]" role="alert">
          {actionError}
        </p>
      ) : null}

      {showReconcile ? (
        <Button
          type="button"
          disabled={reconcile.isPending}
          onClick={() => reconcile.mutate()}
        >
          {reconcile.isPending ? "Rapprochement…" : "Rapprocher"}
        </Button>
      ) : null}

      {section === "overview" ? (
        <>
      <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
        <ProductControlInfoCard title="Échange">
          <ProductControlRow
            label="Opération"
            value={exchange.operationCode}
            mono
          />
          <ProductControlRow
            label="Endpoint"
            value={
              <Link
                href={`/edge/provisioning/product-controls/endpoints/${exchange.endpointId}`}
                className="text-[var(--primary)] underline"
              >
                {shortId(exchange.endpointId)}
              </Link>
            }
          />
          <ProductControlRow
            label="Verticale"
            value={shortId(exchange.productId)}
            mono
          />
          <ProductControlRow
            label="Workflow"
            value={shortId(exchange.workflowId)}
            mono
          />
          <ProductControlRow
            label="Version du contrat"
            value={exchange.contractVersion}
          />
          <ProductControlRow
            label="Rapprochement"
            value={
              <ProductControlStatusBadge
                status={String(exchange.reconciliationStatus)}
              />
            }
          />
          <ProductControlRow
            label="Tentatives"
            value={String(exchange.attemptCount)}
          />
          <ProductControlRow
            label="Relance possible"
            value={exchange.retryEligible ? "Oui" : "Non"}
          />
        </ProductControlInfoCard>

        <ProductControlInfoCard title="Corrélation">
          <ProductControlRow
            label="ID de la demande"
            value={exchange.requestId}
            mono
          />
          <ProductControlRow
            label="ID de corrélation"
            value={exchange.correlationId}
            mono
          />
          <ProductControlRow
            label="Clé d’idempotence"
            value={exchange.idempotencyKey}
            mono
          />
          <ProductControlRow
            label="Empreinte de la demande"
            value={exchange.requestDigest ?? "—"}
            mono
          />
          <ProductControlRow
            label="Empreinte de la réponse"
            value={exchange.responseDigest ?? "—"}
            mono
          />
          <ProductControlRow
            label="Statut HTTP"
            value={
              exchange.httpStatus != null ? String(exchange.httpStatus) : "—"
            }
          />
          <ProductControlRow
            label="Classe d’erreur"
            value={exchange.errorClassification ?? "—"}
          />
          <ProductControlRow
            label="Durée"
            value={
              exchange.durationMs != null ? `${exchange.durationMs} ms` : "—"
            }
          />
          <ProductControlRow
            label="Demandé"
            value={formatProductControlDate(exchange.requestTimestamp)}
          />
          <ProductControlRow
            label="Répondu"
            value={formatProductControlDate(exchange.responseTimestamp)}
          />
        </ProductControlInfoCard>
      </div>
        </>
      ) : null}

      {section === "payloads" ? (
        <>
      <ProductControlInfoCard title="Charge utile de la demande (masquée)">
        <pre className="overflow-x-auto whitespace-pre-wrap font-mono type-xs text-[var(--text-secondary)]">
          {JSON.stringify(safeRequest, null, 2)}
        </pre>
      </ProductControlInfoCard>

      <ProductControlInfoCard title="Charge utile de la réponse (masquée)">
        <pre className="overflow-x-auto whitespace-pre-wrap font-mono type-xs text-[var(--text-secondary)]">
          {JSON.stringify(safeResponse, null, 2)}
        </pre>
      </ProductControlInfoCard>

      <ProductControlInfoCard title="Diagnostics (masqués)">
        <pre className="overflow-x-auto whitespace-pre-wrap font-mono type-xs text-[var(--text-secondary)]">
          {JSON.stringify(safeDiagnostics, null, 2)}
        </pre>
      </ProductControlInfoCard>
        </>
      ) : null}
      </EdgeStudioShell>
    </div>
  );
}
