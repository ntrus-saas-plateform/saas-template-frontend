"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import {
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

const INCLUSION_TYPES = [
  "INCLUDED",
  "OPTIONAL",
  "RESTRICTED",
  "NOT_INCLUDED",
  "ADD_ON_REQUIRED",
  "ENTERPRISE_NEGOTIATED",
] as const;

type OfferCapabilityRow = {
  capabilityId: string;
  capabilityCode?: string;
  inclusionType?: string;
  restrictions?: { numericLimit?: number | null } | null;
};

export default function EdgeCommercialPlanDetailPage() {
  const params = useParams<{ id: string }>();
  const planId = params.id;
  const queryClient = useQueryClient();
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:commercial:plans:read");
  const canManage =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:commercial:plans:manage");
  const canEvaluate =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:commercial:readiness:evaluate");
  const canPublish =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:commercial:offers:publish");

  const [priceBookId, setPriceBookId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [capabilityOpen, setCapabilityOpen] = useState(false);
  const [capabilityForm, setCapabilityForm] = useState({
    capabilityId: "",
    inclusionType: "INCLUDED",
    numericLimit: "",
  });

  const planQuery = useQuery({
    queryKey: ["edge", "commercial", "plans", planId],
    enabled: canRead && Boolean(planId),
    queryFn: async () => {
      const { data } = await edgeApi.getCommercialPlan(planId);
      return data;
    },
  });

  const plan = planQuery.data ?? null;
  const capabilities = useMemo(
    () =>
      ((plan as { capabilities?: OfferCapabilityRow[] } | null)?.capabilities ??
        []) as OfferCapabilityRow[],
    [plan],
  );

  const booksQuery = useQuery({
    queryKey: ["edge", "commercial", "price-books", plan?.productId],
    enabled: canRead && Boolean(plan?.productId),
    queryFn: async () => {
      const { data } = await edgeApi.listPriceBooks(plan!.productId);
      return data ?? [];
    },
  });

  const capabilitiesCatalogQuery = useQuery({
    queryKey: ["edge", "capabilities", "plan-detail"],
    enabled: canManage && capabilityOpen,
    queryFn: async () => {
      const { data } = await edgeApi.listCapabilities();
      return data ?? [];
    },
  });

  const capabilityPickOptions = useMemo(
    () =>
      (capabilitiesCatalogQuery.data ?? []).map((cap) => ({
        id: cap.id,
        label: `${cap.code ?? cap.id} — ${cap.name ?? cap.id}`,
      })),
    [capabilitiesCatalogQuery.data],
  );

  const evaluate = useMutation({
    mutationFn: async () =>
      edgeApi.evaluateCommercialPlanReadiness(planId, {
        priceBookId: priceBookId || null,
      }),
    onSuccess: (res) => {
      setError(null);
      setMessage(
        `Préparation : ${res.data.result}. Blocages : ${(res.data.blockers ?? []).length}`,
      );
    },
    onError: (err) => {
      setMessage(null);
      setError(
        err instanceof EdgeApiError ? err.message : "L’évaluation de la préparation a échoué",
      );
    },
  });

  const publish = useMutation({
    mutationFn: async () =>
      edgeApi.publishCommercialPlan(planId, {
        priceBookId: priceBookId || null,
      }),
    onSuccess: async () => {
      setError(null);
      setMessage("Plan publié avec un instantané immuable.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "plans", planId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "plans"],
      });
    },
    onError: (err) => {
      setMessage(null);
      setError(
        err instanceof EdgeApiError ? err.message : "Publication refusée",
      );
    },
  });

  const linkCapability = useMutation({
    mutationFn: async () => {
      const parsedLimit = Number(capabilityForm.numericLimit);
      const numericLimit =
        capabilityForm.numericLimit.trim() !== "" &&
        Number.isFinite(parsedLimit) &&
        parsedLimit >= 0
          ? Math.floor(parsedLimit)
          : undefined;
      return edgeApi.addCommercialPlanCapability(planId, {
        capabilityId: capabilityForm.capabilityId,
        inclusionType: capabilityForm.inclusionType,
        ...(numericLimit != null ? { numericLimit } : {}),
      });
    },
    onSuccess: async () => {
      setError(null);
      setCapabilityForm({
        capabilityId: "",
        inclusionType: "INCLUDED",
        numericLimit: "",
      });
      setCapabilityOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "plans", planId],
      });
    },
    onError: (err) => {
      setError(
        err instanceof EdgeApiError
          ? err.message
          : "Impossible de lier la capacité",
      );
    },
  });

  if (!canRead) {
    return (
      <EdgeForbiddenState description="Nécessite platform:commercial:plans:read." />
    );
  }

  if (planQuery.isLoading) return <EdgeLoadingState />;
  if (planQuery.isError) {
    return <EdgeErrorState description="Impossible de charger le plan." />;
  }
  if (!plan) {
    return <EdgeErrorState description="Plan introuvable." />;
  }

  return (
    <div className="space-y-[var(--space-5)]">
      <div className="space-y-[var(--space-1)]">
        <Link
          href="/edge/commercial"
          className="type-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          ← Catalogue commercial
        </Link>
        <h1 className="type-xl font-semibold text-[var(--text-primary)]">
          {plan.name}
        </h1>
        <p className="type-sm text-[var(--text-secondary)]">
          {plan.code} · {plan.planTier} · v{plan.version}
        </p>
        <Badge tone={plan.status === "PUBLISHED" ? "success" : "default"}>
          {plan.status}
        </Badge>
      </div>

      <section className="max-w-2xl space-y-[var(--space-3)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="type-md font-semibold">Capacités et quotas</h2>
          {canManage ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setError(null);
                setCapabilityOpen(true);
              }}
            >
              Lier la capacité
            </Button>
          ) : null}
        </div>
        <p className="type-sm text-[var(--text-secondary)]">
          Ces inclusions deviennent des droits BB (modules / quotas) lors du provisionnement de l’abonnement.
        </p>
        {capabilities.length === 0 ? (
          <p className="type-sm text-[var(--text-muted)]">
            Aucune capacité liée pour l’instant. Liez les fonctionnalités et les plafonds de quota (numericLimit) avant de publier.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
            {capabilities.map((row) => {
              const limit = row.restrictions?.numericLimit;
              return (
                <li
                  key={row.capabilityId}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-[var(--space-3)]"
                >
                  <span className="type-sm font-medium">
                    {row.capabilityCode ?? row.capabilityId}
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge>{row.inclusionType ?? "INCLUDED"}</Badge>
                    {limit != null ? (
                      <Badge tone="info">quota ≤ {String(limit)}</Badge>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="max-w-lg space-y-[var(--space-3)]">
        <h2 className="type-md font-semibold">Préparation commerciale</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          La publication est bloquée tant que le produit n’est pas publié, que les capacités ne sont pas valides P1 et qu’aucune devise n’est définie lorsqu’une grille tarifaire est attachée.
        </p>
        <label className="block space-y-1 type-sm">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Grille tarifaire (facultatif)
          </span>
          <Select
            value={priceBookId}
            onChange={(e) => setPriceBookId(e.target.value)}
          >
            <option value="">Aucun</option>
            {(booksQuery.data ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} ({b.currency})
              </option>
            ))}
          </Select>
        </label>
        <div className="flex flex-wrap gap-[var(--space-2)]">
          {canEvaluate ? (
            <Button
              type="button"
              variant="outline"
              disabled={evaluate.isPending}
              onClick={() => evaluate.mutate()}
            >
              Évaluer la préparation
            </Button>
          ) : null}
          {canPublish ? (
            <Button
              type="button"
              disabled={publish.isPending}
              onClick={() => publish.mutate()}
            >
              Publier
            </Button>
          ) : null}
        </div>
        {message ? (
          <p className="type-sm text-[var(--text-primary)]">{message}</p>
        ) : null}
        {error ? (
          <p className="type-sm text-[var(--danger)]" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      {canManage ? (
        <EdgeFormModal
          open={capabilityOpen}
          onOpenChange={setCapabilityOpen}
          title="Lier une capacité au plan"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!capabilityForm.capabilityId.trim()) {
              setError("La capacité est obligatoire.");
              return;
            }
            linkCapability.mutate();
          }}
          submitting={linkCapability.isPending}
          submitLabel="Lier la capacité"
          error={error}
          testId="plan-detail-capability-form"
        >
          <Field label="Capacité" required>
            <ListOrUuidField
              value={capabilityForm.capabilityId}
              onChange={(capabilityId) =>
                setCapabilityForm((c) => ({ ...c, capabilityId }))
              }
              options={capabilityPickOptions}
              placeholder="Sélectionner une capacité"
              fallbackPlaceholder="ID de capacité P1"
              required
              aria-label="Capacité"
            />
          </Field>
          <Field label="Type d’inclusion">
            <Select
              value={capabilityForm.inclusionType}
              onChange={(e) =>
                setCapabilityForm((c) => ({
                  ...c,
                  inclusionType: e.target.value,
                }))
              }
            >
              {INCLUSION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Limite numérique du quota">
            <Input
              type="number"
              min={0}
              step={1}
              value={capabilityForm.numericLimit}
              onChange={(e) =>
                setCapabilityForm((c) => ({
                  ...c,
                  numericLimit: e.target.value,
                }))
              }
              aria-label="Limite numérique"
            />
          </Field>
        </EdgeFormModal>
      ) : null}
    </div>
  );
}
