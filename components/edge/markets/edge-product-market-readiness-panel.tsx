"use client";

/**
 * Product × Market readiness — explicit targeting + backend-evaluated assessments.
 * Distinct from product publication readiness (/edge/readiness evaluations).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { allowedProductMarketReadinessTargets } from "@/lib/edge/product-market-readiness";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeProductMarketReadinessAssessment } from "@/types/edge";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "La requête a échoué";
}

function unwrapList<T>(res: { data?: T } | T): T {
  if (res && typeof res === "object" && "data" in res && res.data != null) {
    return res.data as T;
  }
  return res as T;
}

export function EdgeProductMarketReadinessPanel() {
  const qc = useQueryClient();
  const { permissions, activeVerticalId } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:product_market:read",
      "platform:commercial:markets:read",
      "platform:readiness:evaluate",
    ]);
  const canManage =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:product_market:manage",
      "platform:readiness:evaluate",
      "platform:commercial:markets:manage",
    ]);

  const [productId, setProductId] = useState("");
  const [marketId, setMarketId] = useState("");
  const [transitionTo, setTransitionTo] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [selected, setSelected] =
    useState<EdgeProductMarketReadinessAssessment | null>(null);

  const productsQ = useQuery({
    queryKey: ["edge", "products", "pm-readiness", activeVerticalId],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        verticalId: activeVerticalId ?? undefined,
        limit: 100,
      });
      return data ?? [];
    },
  });

  const marketsQ = useQuery({
    queryKey: ["edge", "commercial-markets", "pm-readiness", activeVerticalId],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialMarkets({
        verticalId: activeVerticalId ?? undefined,
        limit: 100,
      });
      return data;
    },
  });

  const assessmentsQ = useQuery({
    queryKey: ["edge", "product-market-readiness", productId || "all", marketId || "all"],
    enabled: canRead,
    queryFn: async () => {
      const res = await edgeApi.listProductMarketReadiness({
        productId: productId || undefined,
        marketId: marketId || undefined,
        limit: 50,
      });
      const data = unwrapList(res);
      return Array.isArray(data) ? data : [];
    },
  });

  const evaluateMut = useMutation({
    mutationFn: async () =>
      edgeApi.evaluateProductMarketReadiness({ productId, marketId }),
    onSuccess: async (res) => {
      setActionError(null);
      const assessment = unwrapList(res);
      setSelected(assessment);
      await qc.invalidateQueries({ queryKey: ["edge", "product-market-readiness"] });
      await qc.invalidateQueries({ queryKey: ["edge", "product-market-targets"] });
    },
    onError: (e) => setActionError(errMessage(e)),
  });

  const transitionMut = useMutation({
    mutationFn: async (input: { id: string; toStatus: string; rowVersion: number }) =>
      edgeApi.transitionProductMarketReadiness(input.id, {
        toStatus: input.toStatus,
        expectedRowVersion: input.rowVersion,
      }),
    onSuccess: async (res) => {
      setActionError(null);
      setSelected(unwrapList(res));
      await qc.invalidateQueries({ queryKey: ["edge", "product-market-readiness"] });
    },
    onError: (e) => setActionError(errMessage(e)),
  });

  const marketItems = marketsQ.data?.items ?? [];
  const rows = assessmentsQ.data ?? [];
  const transitionTargets = useMemo(
    () =>
      selected
        ? allowedProductMarketReadinessTargets(
            selected.status,
            selected.blockers ?? [],
          )
        : [],
    [selected],
  );
  const transitionValue =
    transitionTo && transitionTargets.includes(transitionTo)
      ? transitionTo
      : (transitionTargets[0] ?? "");

  if (!canRead) {
    return (
      <p className="type-sm text-[var(--text-muted)]">
        Vous n’avez pas la permission de consulter la préparation verticale-marché.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-4)]">
      <div>
        <h2 className="type-md font-semibold text-[var(--text-primary)]">
          Préparation verticale × marché
        </h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Ciblage explicite verticale-marché avec des évaluations faites par le backend. Les blocages obligatoires ne peuvent pas être approuvés depuis l’interface. La préparation à la publication reste dans{" "}
          <Link href="/edge/readiness" className="text-[var(--primary)] underline">
            Préparation de la verticale
          </Link>
          .
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1" data-testid="pm-readiness-product">
          <span className="type-xs uppercase text-[var(--text-muted)]">Verticale</span>
          <Select
            className={fieldControlClass}
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
          >
            <option value="">Tous / sélectionner…</option>
            {(productsQ.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.code})
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1" data-testid="pm-readiness-market">
          <span className="type-xs uppercase text-[var(--text-muted)]">Marché</span>
          <Select
            className={fieldControlClass}
            value={marketId}
            onChange={(e) => setMarketId(e.target.value)}
          >
            <option value="">Tous / sélectionner…</option>
            {marketItems.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.code})
              </option>
            ))}
          </Select>
        </label>
        {canManage ? (
          <div className="flex items-end">
            <Button
              size="sm"
              disabled={
                evaluateMut.isPending || !productId || !marketId
              }
              onClick={() => evaluateMut.mutate()}
              data-testid="pm-readiness-evaluate"
            >
              Évaluer la paire
            </Button>
          </div>
        ) : null}
      </div>

      {actionError ? (
        <p className="type-sm text-[var(--danger)]">{actionError}</p>
      ) : null}

      {assessmentsQ.isLoading ? (
        <EdgeLoadingState label="Chargement des évaluations verticale-marché…" />
      ) : null}
      {assessmentsQ.isError ? (
        <EdgeErrorState
          description={errMessage(assessmentsQ.error)}
          onRetry={() => void assessmentsQ.refetch()}
        />
      ) : null}

      {assessmentsQ.isSuccess && rows.length === 0 ? (
        <EdgeEmptyState
          title="Aucune évaluation verticale-marché"
          description="Sélectionnez une verticale et un marché, puis évaluez. Les dimensions de marché obligatoires (réglementation, localisation, devise) exigent des évaluations avec sourceRef."
        />
      ) : null}

      {rows.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
            {rows.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-left hover:bg-[var(--surface-muted)] ${
                    selected?.id === a.id ? "bg-[var(--surface-muted)]" : ""
                  }`}
                  onClick={() => setSelected(a)}
                >
                  <span className="type-sm">
                    <span className="font-medium">
                      v{a.assessmentVersion} · {a.result ?? "—"}
                    </span>
                    <span className="block type-caption text-[var(--text-muted)]">
                      {a.productId.slice(0, 8)}… × {a.marketId.slice(0, 8)}…
                      {a.blockers?.length
                        ? ` · ${a.blockers.length} blocker(s)`
                        : ""}
                    </span>
                  </span>
                  <StatusBadge status={a.status} />
                </button>
              </li>
            ))}
          </ul>

          <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
            {!selected ? (
              <p className="type-sm text-[var(--text-muted)]">
                Sélectionnez une évaluation pour examiner ses contrôles et transitions.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selected.status} />
                  <span className="type-caption">
                    résultat={selected.result ?? "—"} · ligne v{selected.rowVersion}
                  </span>
                </div>
                {selected.blockers?.length ? (
                  <div>
                    <p className="type-xs uppercase text-[var(--danger)]">
                      Blocages
                    </p>
                    <ul className="type-sm list-disc pl-4 text-[var(--danger)]">
                      {selected.blockers.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {selected.warnings?.length ? (
                  <div>
                    <p className="type-xs uppercase text-[var(--warning)]">
                      Avertissements
                    </p>
                    <ul className="type-sm list-disc pl-4">
                      {selected.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <ul className="space-y-1">
                  {(selected.checks ?? []).map((c) => (
                    <li
                      key={c.code}
                      className="type-sm flex justify-between gap-2 border-b border-[var(--border-subtle)] py-1"
                    >
                      <span>
                        {c.code}
                        {c.mandatory ? " *" : ""}
                      </span>
                      <span
                        className={
                          c.passed
                            ? "text-[var(--success)]"
                            : "text-[var(--danger)]"
                        }
                      >
                        {c.passed ? "pass" : "fail"}
                      </span>
                    </li>
                  ))}
                </ul>
                {canManage && transitionTargets.length > 0 ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="space-y-1">
                      <span className="type-xs uppercase text-[var(--text-muted)]">
                        Transition
                      </span>
                      <Select
                        id="pm-readiness-transition"
                        className={fieldControlClass}
                        value={transitionValue}
                        onChange={(e) => setTransitionTo(e.target.value)}
                      >
                        {transitionTargets.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <Button
                      size="sm"
                      disabled={transitionMut.isPending || !transitionValue}
                      onClick={() => {
                        if (!selected || !transitionValue) return;
                        transitionMut.mutate({
                          id: selected.id,
                          toStatus: transitionValue,
                          rowVersion: selected.rowVersion,
                        });
                      }}
                    >
                      Appliquer
                    </Button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
