"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EdgeApiError, edgeApi } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { hasEdgePermission } from "@/lib/edge/permissions";

type PolicyRow = Record<string, unknown> & {
  id: string;
  code?: string;
  name?: string;
  description?: string | null;
  status?: string;
  current_version?: number;
  active_version?: number | null;
  effective_at?: string | null;
  policy_data?: Record<string, unknown>;
  created_by?: string | null;
};

const baselinePolicyJson = JSON.stringify(
  {
    schemaVersion: 1,
    mfaRequired: true,
    maxSessionAgeMinutes: 480,
    privilegedAccessApprovalRequired: true,
    separationOfDutiesRequired: true,
  },
  null,
  2,
);

function message(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "La requête a échoué";
}

export function IamPolicyConsole() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "security:policies:read");
  const queryClient = useQueryClient();
  const code = "EDGE_SECURITY_BASELINE";
  const [name, setName] = useState("Socle de sécurité Edge");
  const [description, setDescription] = useState("");
  const [policyJson, setPolicyJson] = useState(baselinePolicyJson);
  const [effectiveAt, setEffectiveAt] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const policiesQuery = useQuery({
    queryKey: ["edge", "iam", "policies"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listIamPolicies();
      return data as PolicyRow[];
    },
  });
  const refresh = async () =>
    queryClient.invalidateQueries({ queryKey: ["edge", "iam", "policies"] });
  const createVersion = useMutation({
    mutationFn: async () => {
      const normalizedCode = code.trim().toUpperCase();
      if (normalizedCode !== "EDGE_SECURITY_BASELINE") {
        throw new Error("Seul le socle de sécurité Edge gouverné est pris en charge.");
      }
      if (!name.trim()) throw new Error("Le nom de la politique est obligatoire.");
      let parsed: unknown;
      try {
        parsed = JSON.parse(policyJson);
      } catch {
        throw new Error("Le document de politique doit être un JSON valide.");
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Le document de politique doit être un objet JSON.");
      }
      const policyData = parsed as Record<string, unknown>;
      const effective = effectiveAt ? new Date(effectiveAt) : null;
      if (effective && !Number.isFinite(effective.getTime())) {
        throw new Error("La date d’effet n’est pas valide.");
      }
      return edgeApi.upsertIamPolicy({
        code: normalizedCode,
        name: name.trim(),
        description: description.trim() || null,
        policyData,
        effectiveAt: effective?.toISOString() ?? null,
      });
    },
    onSuccess: async () => {
      setDescription("");
      setPolicyJson(baselinePolicyJson);
      setEffectiveAt("");
      setError(null);
      setNotice("Version de politique enregistrée comme brouillon.");
      await refresh();
    },
    onError: (reason) => {
      setNotice(null);
      setError(message(reason));
    },
  });
  const activatePolicy = useMutation({
    mutationFn: (id: string) => edgeApi.activateIamPolicy(id),
    onSuccess: async () => {
      setError(null);
      setNotice("Version de politique activée et appliquée par l’authentification Edge.");
      await refresh();
    },
    onError: (reason) => {
      setNotice(null);
      setError(message(reason));
    },
  });

  if (!canRead) {
    return (
      <p className="type-sm text-[var(--text-secondary)]">
        La lecture des politiques IAM nécessite security:policies:read.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-4)]">
      {notice ? <p role="status" className="type-sm text-[var(--success)]">{notice}</p> : null}
      {error ? <p role="alert" className="type-sm text-[var(--danger)]">{error}</p> : null}
      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Version du registre de politiques</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Le socle approuvé est appliqué par l’authentification Edge : la MFA est obligatoire, la durée des sessions est limitée, les accès privilégiés exigent une approbation et l’activation d’une politique exige un autre approbateur.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Code de la politique</span>
            <input className={fieldControlClass} value={code} readOnly aria-readonly="true" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Nom</span>
            <input className={fieldControlClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={160} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">En vigueur à partir du (facultatif)</span>
            <input className={fieldControlClass} type="datetime-local" value={effectiveAt} onChange={(e) => setEffectiveAt(e.target.value)} />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="type-xs text-[var(--text-muted)]">Description</span>
            <textarea className={fieldControlClass} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={1000} />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="type-xs text-[var(--text-muted)]">Document de politique (objet JSON)</span>
            <textarea className={`${fieldControlClass} font-mono`} value={policyJson} onChange={(e) => setPolicyJson(e.target.value)} rows={8} spellCheck={false} />
          </label>
          <EdgePermissionGate permission="iam:policies:manage">
            <Button disabled={!code.trim() || !name.trim() || createVersion.isPending} loading={createVersion.isPending} onClick={() => createVersion.mutate()}>
              Enregistrer la version brouillon
            </Button>
          </EdgePermissionGate>
        </div>
      </section>
      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Versions et approbations de politique</h2>
        {policiesQuery.isPending ? <EdgeLoadingState /> : null}
        {policiesQuery.isError ? <EdgeErrorState description={message(policiesQuery.error)} onRetry={() => void policiesQuery.refetch()} /> : null}
        {policiesQuery.isSuccess && policiesQuery.data.length === 0 ? (
          <EdgeEmptyState title="Aucune politique IAM" description="Créez un brouillon documenté pour démarrer le versionnage contrôlé de la politique." />
        ) : null}
        {policiesQuery.isSuccess && policiesQuery.data.length > 0 ? (
          <ul className="divide-y divide-[var(--border)]">
            {policiesQuery.data.map((policy) => (
              <li key={policy.id} className="flex flex-wrap items-start justify-between gap-3 py-4 type-sm">
                <div>
                  <p className="font-medium">{policy.name ?? policy.code ?? policy.id}</p>
                  <p className="font-mono text-[var(--text-muted)]">
                    {policy.code ?? policy.id} · brouillon v{policy.current_version ?? "?"} · {policy.status ?? "UNKNOWN"}
                    {policy.active_version ? ` · appliquée v${policy.active_version}` : ""}
                  </p>
                  <p className="text-[var(--text-secondary)]">{policy.description || "Aucune description"}</p>
                  <p className="text-[var(--text-muted)]">
                    {policy.effective_at ? `En vigueur ${new Date(policy.effective_at).toLocaleString()}` : "Aucune date d’effet"}
                    {policy.created_by ? ` · créé par ${policy.created_by}` : ""}
                  </p>
                </div>
                {policy.status === "DRAFT" ? (
                  <EdgePermissionGate permission="iam:policies:manage">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={activatePolicy.isPending}
                      loading={activatePolicy.isPending}
                      onClick={() => activatePolicy.mutate(policy.id)}
                    >
                      Activer (second approbateur)
                    </Button>
                  </EdgePermissionGate>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
