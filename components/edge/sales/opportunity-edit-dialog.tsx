"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";

const FORECAST_CATEGORIES = [
  { value: "PIPELINE", label: "Pipeline" },
  { value: "BEST_CASE", label: "Meilleur cas" },
  { value: "MOST_LIKELY", label: "Le plus probable" },
  { value: "COMMIT", label: "Engagé" },
  { value: "OMITTED", label: "Exclue de la prévision" },
];

type Draft = {
  name: string;
  needSummary: string;
  scopeSummary: string;
  estimatedValue: string;
  currency: string;
  probability: string;
  expectedCloseDate: string;
  forecastCategory: string;
};

function str(v: unknown): string {
  return v === null || v === undefined ? "" : String(v);
}

function fromOpportunity(opp: Record<string, unknown>): Draft {
  const close = str(opp.expectedCloseDate);
  return {
    name: str(opp.name),
    needSummary: str(opp.needSummary),
    scopeSummary: str(opp.scopeSummary),
    estimatedValue: str(opp.estimatedValue),
    currency: str(opp.currency) || "USD",
    // Stored as a fraction (0–1); edited as a percentage.
    probability:
      opp.probability === null || opp.probability === undefined
        ? ""
        : String(Math.round(Number(opp.probability) * 10000) / 100),
    expectedCloseDate: close.length >= 10 ? close.slice(0, 10) : "",
    forecastCategory: str(opp.forecastCategory) || "PIPELINE",
  };
}

function validate(d: Draft): string | null {
  if (!d.name.trim()) return "Donnez un nom à l’opportunité.";
  if (!/^[A-Z]{3}$/.test(d.currency.trim().toUpperCase())) {
    return "La devise doit être un code ISO à trois lettres, par exemple USD.";
  }
  if (d.estimatedValue.trim()) {
    const v = Number(d.estimatedValue);
    if (!Number.isFinite(v) || v < 0) return "La valeur estimée doit être positive ou nulle.";
  }
  if (d.probability.trim()) {
    const p = Number(d.probability);
    if (!Number.isFinite(p) || p < 0 || p > 100) {
      return "La probabilité doit être comprise entre 0 et 100.";
    }
  }
  return null;
}

/** Edit the commercial details of an open opportunity (PUT sales/opportunities/:id). */
export function OpportunityEditButton({
  opportunityId,
  opportunity,
  closed,
}: {
  opportunityId: string;
  opportunity: Record<string, unknown>;
  closed: boolean;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => fromOpportunity(opportunity));
  const [error, setError] = useState<string | null>(null);
  const initial = fromOpportunity(opportunity);
  const dirty = JSON.stringify(initial) !== JSON.stringify(draft);

  const save = useMutation({
    mutationFn: () => {
      const problem = validate(draft);
      if (problem) throw new Error(problem);
      return edgeApi.updateSalesOpportunity(opportunityId, {
        name: draft.name.trim(),
        needSummary: draft.needSummary.trim() || null,
        scopeSummary: draft.scopeSummary.trim() || null,
        estimatedValue: draft.estimatedValue.trim()
          ? Number(draft.estimatedValue)
          : null,
        currency: draft.currency.trim().toUpperCase(),
        probability: draft.probability.trim()
          ? Number(draft.probability) / 100
          : null,
        expectedCloseDate: draft.expectedCloseDate || null,
        forecastCategory: draft.forecastCategory,
      });
    },
    onSuccess: async () => {
      setOpen(false);
      setError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", opportunityId],
      });
      await queryClient.invalidateQueries({ queryKey: ["edge", "sales"] });
    },
    onError: (err) =>
      setError(
        err instanceof EdgeApiError || err instanceof Error
          ? err.message
          : "L’opportunité n’a pas pu être enregistrée.",
      ),
  });

  const set = (key: keyof Draft) => (value: string) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <EdgePermissionGate permission="platform:sales:opportunities:update">
      <Button
        size="sm"
        variant="secondary"
        disabled={closed}
        title={closed ? "Rouvrez l’opportunité pour la modifier." : undefined}
        onClick={() => {
          setDraft(fromOpportunity(opportunity));
          setError(null);
          setOpen(true);
        }}
        data-testid="opportunity-edit-open"
      >
        <Pencil className="size-4" aria-hidden />
        Modifier les détails
      </Button>
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Modifier l’opportunité"
        description="Les changements d’étape passent par le changement d’étape ci-dessous."
        onSubmit={() => save.mutate()}
        submitting={save.isPending}
        submitLabel="Enregistrer les modifications"
        error={error}
        dirty={dirty}
        testId="opportunity-edit-form"
      >
        <div className="grid gap-[var(--space-3)] md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Nom" required>
              <Input
                value={draft.name}
                maxLength={240}
                onChange={(e) => set("name")(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Valeur estimée">
            <Input
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={draft.estimatedValue}
              onChange={(e) => set("estimatedValue")(e.target.value)}
            />
          </Field>
          <Field label="Devise" required>
            <Input
              value={draft.currency}
              maxLength={3}
              onChange={(e) => set("currency")(e.target.value.toUpperCase())}
            />
          </Field>
          <Field label="Probabilité (%)">
            <Input
              type="number"
              min={0}
              max={100}
              value={draft.probability}
              onChange={(e) => set("probability")(e.target.value)}
            />
          </Field>
          <Field label="Date de clôture prévue">
            <Input
              type="date"
              value={draft.expectedCloseDate}
              onChange={(e) => set("expectedCloseDate")(e.target.value)}
            />
          </Field>
          <div className="md:col-span-2">
            <Field label="Catégorie de prévision">
              <Select
                value={draft.forecastCategory}
                onChange={(e) => set("forecastCategory")(e.target.value)}
              >
                {FORECAST_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Besoin du client">
              <Textarea
                rows={3}
                value={draft.needSummary}
                onChange={(e) => set("needSummary")(e.target.value)}
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Périmètre">
              <Textarea
                rows={3}
                value={draft.scopeSummary}
                onChange={(e) => set("scopeSummary")(e.target.value)}
              />
            </Field>
          </div>
        </div>
      </EdgeFormModal>
    </EdgePermissionGate>
  );
}
