"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { EdgeProductMarketReadinessPanel } from "@/components/edge/markets/edge-product-market-readiness-panel";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

function resultTone(
  result?: string,
): "default" | "success" | "warning" | "danger" | "info" {
  switch (result) {
    case "READY":
      return "success";
    case "NEEDS_REVIEW":
      return "warning";
    case "BLOCKED":
    case "NOT_READY":
      return "danger";
    default:
      return "default";
  }
}

export default function EdgeReadinessPage() {
  const queryClient = useQueryClient();
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:readiness:evaluate");

  const [productId, setProductId] = useState("");
  const [versionId, setVersionId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [profileCode, setProfileCode] = useState("");
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalOk, setEvalOk] = useState<string | null>(null);
  const [evaluateOpen, setEvaluateOpen] = useState(false);

  const evaluationsQuery = useQuery({
    queryKey: ["edge", "readiness-evaluations"],
    enabled: allowed,
    queryFn: async () => {
      const { data } = await edgeApi.listReadinessEvaluations({ limit: 50 });
      return data ?? [];
    },
  });

  const canReadProducts =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:products:read");

  const productsQuery = useQuery({
    queryKey: ["edge", "products", "readiness-picker"],
    enabled: allowed && canReadProducts,
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({ limit: 100 });
      return data ?? [];
    },
  });

  const versionsQuery = useQuery({
    queryKey: ["edge", "products", productId, "versions", "readiness"],
    enabled: allowed && Boolean(productId),
    queryFn: async () => {
      const { data } = await edgeApi.listProductVersions(productId);
      return data ?? [];
    },
  });

  const evaluateMutation = useMutation({
    mutationFn: async () =>
      edgeApi.evaluateReadiness(productId, {
        productVersionId: versionId,
        ...(profileId.trim() ? { profileId: profileId.trim() } : {}),
        ...(profileCode.trim() ? { profileCode: profileCode.trim() } : {}),
      }),
    onSuccess: async (res) => {
      setEvalOk(`Résultat : ${res.data?.result ?? "completed"}`);
      setEvalError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "readiness-evaluations"],
      });
    },
    onError: (err) => {
      setEvalOk(null);
      setEvalError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "L’évaluation a échoué",
      );
    },
  });

  const evaluations = evaluationsQuery.data ?? [];
  const needingAttention = useMemo(
    () =>
      evaluations.filter(
        (e) => e.result && e.result !== "READY",
      ),
    [evaluations],
  );

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Nécessite platform:readiness:evaluate." />
    );
  }

  function onEvaluate(e: FormEvent) {
    e.preventDefault();
    if (!productId || !versionId) {
      setEvalError("La verticale et la version sont obligatoires.");
      return;
    }
    evaluateMutation.mutate();
  }

  return (
    <div className="ds-page space-y-[var(--space-5)]">
      <EdgeContextModeBanner domainLabel="Préparation de la verticale" />
      <header className="space-y-[var(--space-1)]">
        <h1 className="type-xl font-semibold text-[var(--text-primary)]">
          Préparation
        </h1>
        <p className="type-sm text-[var(--text-secondary)]">
          Deux évaluations distinctes : (1) la version de la verticale{" "}
          <strong>préparation à la publication</strong> et (2){" "}
          <strong>Préparation verticale × marché</strong> avec des blocages obligatoires. La provenance de la dimension marché est gérée dans{" "}
          <Link href="/edge/markets" className="text-[var(--primary)] underline">
            Marchés
          </Link>
          .
        </p>
      </header>

      <EdgePermissionGate permission="platform:readiness:evaluate">
        <div className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]">
          <h2 className="type-sm font-semibold text-[var(--text-primary)]">
            Évaluer la verticale
          </h2>
          <Button
            size="sm"
            onClick={() => {
              setEvalError(null);
              setEvalOk(null);
              setEvaluateOpen(true);
            }}
            data-testid="evaluate-product-open"
          >
            Évaluer
          </Button>
        </div>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:readiness:evaluate">
        <EdgeFormModal
          open={evaluateOpen}
          onOpenChange={setEvaluateOpen}
          title="Évaluer la verticale"
          onSubmit={onEvaluate}
          submitting={evaluateMutation.isPending}
          submitLabel="Évaluer"
          error={evalError}
          testId="evaluate-product-form"
        >
          <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
            <Field label="Verticale" required>
              <Select
                value={productId}
                onChange={(e) => {
                  setProductId(e.target.value);
                  setVersionId("");
                }}
              >
                <option value="">Sélectionner une verticale…</option>
                {(productsQuery.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Version" required>
              <Select
                value={versionId}
                onChange={(e) => setVersionId(e.target.value)}
                disabled={!productId}
              >
                <option value="">Sélectionner une version…</option>
                {(versionsQuery.data ?? []).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.version} · {v.status}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Code du profil"
              hint="Facultatif. Utilise la politique de publication standard des verticales si vide."
            >
              <Input
                value={profileCode}
                onChange={(e) => setProfileCode(e.target.value)}
                placeholder="Politique de publication standard des verticales"
              />
            </Field>
            <Field
              label="ID du profil"
              hint="UUID facultatif pour forcer le profil lorsque vous le connaissez déjà."
            >
              <Input
                value={profileId}
                onChange={(e) => setProfileId(e.target.value)}
                placeholder="UUID du profil (facultatif)"
              />
            </Field>
          </div>
          {evalOk ? (
            <p className="type-sm text-[var(--success)]">{evalOk}</p>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>

      {evaluationsQuery.isLoading ? <EdgeLoadingState /> : null}
      {evaluationsQuery.isError ? (
        <EdgeErrorState
          description={
            evaluationsQuery.error instanceof Error
              ? evaluationsQuery.error.message
              : "Impossible de charger les évaluations"
          }
          onRetry={() => void evaluationsQuery.refetch()}
        />
      ) : null}

      {evaluationsQuery.isSuccess && needingAttention.length ? (
        <section className="space-y-[var(--space-2)]">
          <h2 className="type-md font-semibold text-[var(--text-primary)]">
            À traiter
          </h2>
          <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
            {needingAttention.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)]"
              >
                <span>
                  <Link
                    href={`/edge/catalog/${item.productId}`}
                    className="font-medium text-[var(--primary)]"
                  >
                    {item.productId}
                  </Link>
                  <span className="mt-1 block type-xs text-[var(--text-muted)]">
                    Version {item.productVersionId}
                    {item.blockers?.length
                      ? ` · ${item.blockers.join(", ")}`
                      : ""}
                  </span>
                </span>
                <Badge tone={resultTone(item.result)}>{item.result}</Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {evaluationsQuery.isSuccess ? (
        <section className="space-y-[var(--space-2)]">
          <h2 className="type-md font-semibold text-[var(--text-primary)]">
            Évaluations récentes
          </h2>
          {!evaluations.length ? (
            <EdgeEmptyState
              title="Aucune évaluation pour l’instant"
              description="Lancez une évaluation sur une version de verticale pour voir les résultats ici."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {evaluations.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)]"
                >
                  <span>
                    <Link
                      href={`/edge/catalog/${item.productId}`}
                      className="font-medium text-[var(--primary)]"
                    >
                      {item.productId}
                    </Link>
                    <span className="mt-1 block type-xs text-[var(--text-muted)]">
                      {[item.productVersionId, item.createdAt]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <Badge tone={resultTone(item.result)}>{item.result}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]">
        <EdgeProductMarketReadinessPanel />
      </section>
    </div>
  );
}
