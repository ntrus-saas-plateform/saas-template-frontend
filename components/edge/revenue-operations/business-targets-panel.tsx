"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi } from "@/lib/api/edge";

type Target = {
  id: string;
  code: string;
  name: string;
  metricCode: string;
  periodStart: string;
  periodEnd: string;
  targetValue: number | string;
  currency: string;
  status: string;
};

type MetricOption = { code: string; name?: string | null; status?: string | null };

function pageItems<T>(data: unknown): T[] {
  if (!data || typeof data !== "object") return [];
  const outer = (data as { data?: unknown }).data ?? data;
  if (Array.isArray(outer)) return outer as T[];
  const items = (outer as { items?: unknown }).items;
  return Array.isArray(items) ? (items as T[]) : [];
}

const day = (v: string) =>
  v ? new Date(v).toLocaleDateString("fr-FR", { timeZone: "UTC" }) : "—";

const EMPTY = {
  code: "",
  name: "",
  metricCode: "",
  periodStart: "",
  periodEnd: "",
  targetValue: "",
  currency: "USD",
};

/** Revenue targets: list (platform:business:read) and create (platform:business:targets:manage). */
export function BusinessTargetsPanel({ verticalId }: { verticalId?: string | null }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const targetsQuery = useQuery({
    queryKey: ["edge", "business", "targets", verticalId ?? "all"],
    queryFn: () =>
      edgeApi.listBusinessTargets({ limit: 100, verticalId: verticalId ?? undefined }),
  });

  const metricsQuery = useQuery({
    queryKey: ["edge", "revenue", "metrics", "target-pick"],
    queryFn: () => edgeApi.listRevenueMetricDefinitions({ limit: 100 }),
    enabled: open,
  });
  const metrics = pageItems<MetricOption>(metricsQuery.data);

  const create = useMutation({
    mutationFn: () => {
      const value = Number(form.targetValue);
      if (form.code.trim().length < 2) throw new Error("Le code doit comporter au moins 2 caractères.");
      if (!form.name.trim()) throw new Error("Donnez un nom à l’objectif.");
      if (!form.metricCode) throw new Error("Choisissez la métrique mesurée par cet objectif.");
      if (!form.periodStart || !form.periodEnd) throw new Error("Définissez le début et la fin de la période.");
      if (form.periodEnd <= form.periodStart) throw new Error("La période doit se terminer après son début.");
      if (!form.targetValue.trim() || !Number.isFinite(value)) throw new Error("Saisissez une valeur cible numérique.");
      if (!/^[A-Z]{3}$/.test(form.currency)) throw new Error("La devise doit être un code ISO à trois lettres.");
      return edgeApi.createBusinessTarget({
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        metricCode: form.metricCode,
        periodStart: form.periodStart,
        periodEnd: form.periodEnd,
        targetValue: value,
        currency: form.currency,
      });
    },
    onSuccess: async () => {
      setOpen(false);
      setForm(EMPTY);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["edge", "business", "targets"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "L’objectif n’a pas pu être créé."),
  });

  const set = (k: keyof typeof EMPTY) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const targets = pageItems<Target>(targetsQuery.data);

  return (
    <section className="space-y-3" data-testid="rev-targets">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="type-md font-semibold">Objectifs</h2>
          <p className="type-sm text-[var(--text-secondary)]">
            Buts fixés pour une métrique sur une période. L’avancement est comparé aux instantanés enregistrés.
          </p>
        </div>
        <EdgePermissionGate permission="platform:business:targets:manage">
          <Button
            size="sm"
            onClick={() => {
              setError(null);
              setOpen(true);
            }}
            data-testid="rev-target-create-open"
          >
            <Plus className="size-4" aria-hidden />
            Nouvel objectif
          </Button>
        </EdgePermissionGate>
      </div>

      {targetsQuery.isLoading ? (
        <EdgeLoadingState label="Chargement des objectifs…" />
      ) : targetsQuery.isError ? (
        <EdgeErrorState
          description={(targetsQuery.error as Error)?.message ?? "Les objectifs n’ont pas pu être chargés."}
          onRetry={() => void targetsQuery.refetch()}
        />
      ) : targets.length === 0 ? (
        <EdgeEmptyState
          title="Aucun objectif pour l’instant"
          description="Créez un objectif pour suivre une métrique par rapport à un but sur une période."
        />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)]">
          <table className="w-full type-sm tabular-nums" data-testid="rev-targets-table">
            <thead className="bg-[var(--surface-muted)] text-left text-[var(--text-secondary)]">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Cible</th>
                <th scope="col" className="px-3 py-2 font-medium">Métrique</th>
                <th scope="col" className="px-3 py-2 font-medium">Période</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">But</th>
                <th scope="col" className="px-3 py-2 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody>
              {targets.map((t) => (
                <tr key={t.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2">
                    <div className="font-medium">{t.name}</div>
                    <div className="text-[var(--text-muted)]">{t.code}</div>
                  </td>
                  <td className="px-3 py-2">{t.metricCode}</td>
                  <td className="px-3 py-2">
                    {day(t.periodStart)} – {day(t.periodEnd)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {Number(t.targetValue).toLocaleString("fr-FR")} {t.currency}
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge status={t.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Nouvel objectif"
        description="Un objectif n’est plus modifiable après sa création ; créez-en un nouveau pour une nouvelle période."
        onSubmit={() => create.mutate()}
        submitting={create.isPending}
        submitLabel="Créer l’objectif"
        error={error}
        dirty={JSON.stringify(form) !== JSON.stringify(EMPTY)}
        testId="rev-target-form"
      >
        <div className="grid gap-[var(--space-3)] md:grid-cols-2">
          <Field label="Code" required hint="Par exemple FY27_MRR">
            <Input value={form.code} onChange={(e) => set("code")(e.target.value.toUpperCase())} />
          </Field>
          <Field label="Nom" required>
            <Input value={form.name} onChange={(e) => set("name")(e.target.value)} />
          </Field>
          <div className="md:col-span-2">
            <Field
              label="Métrique"
              required
              hint={
                metricsQuery.isLoading
                  ? "Chargement des définitions de métriques…"
                  : metrics.length === 0
                    ? "Aucune métrique n’est encore définie. Définissez-en une d’abord dans la section Métriques."
                    : undefined
              }
            >
              <Select value={form.metricCode} onChange={(e) => set("metricCode")(e.target.value)}>
                <option value="">Choisir une métrique…</option>
                {metrics.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.name ? `${m.name} (${m.code})` : m.code}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Début de période" required>
            <Input type="date" value={form.periodStart} onChange={(e) => set("periodStart")(e.target.value)} />
          </Field>
          <Field label="Fin de période" required>
            <Input type="date" value={form.periodEnd} onChange={(e) => set("periodEnd")(e.target.value)} />
          </Field>
          <Field label="Valeur cible" required>
            <Input
              type="number"
              step="0.01"
              inputMode="decimal"
              value={form.targetValue}
              onChange={(e) => set("targetValue")(e.target.value)}
            />
          </Field>
          <Field label="Devise" required>
            <Input
              value={form.currency}
              maxLength={3}
              onChange={(e) => set("currency")(e.target.value.toUpperCase())}
            />
          </Field>
        </div>
      </EdgeFormModal>
    </section>
  );
}
