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
  return "Request failed";
}

export function IamPolicyConsole() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "security:policies:read");
  const queryClient = useQueryClient();
  const code = "EDGE_SECURITY_BASELINE";
  const [name, setName] = useState("Edge security baseline");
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
        throw new Error("Only the governed Edge security baseline is supported.");
      }
      if (!name.trim()) throw new Error("Policy name is required.");
      let parsed: unknown;
      try {
        parsed = JSON.parse(policyJson);
      } catch {
        throw new Error("Policy document must be valid JSON.");
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Policy document must be a JSON object.");
      }
      const policyData = parsed as Record<string, unknown>;
      const effective = effectiveAt ? new Date(effectiveAt) : null;
      if (effective && !Number.isFinite(effective.getTime())) {
        throw new Error("Effective date is invalid.");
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
      setNotice("Policy version saved as a draft.");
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
      setNotice("Policy version activated and enforced by Edge authentication.");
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
        Reading IAM policy records requires security:policies:read.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-4)]">
      {notice ? <p role="status" className="type-sm text-[var(--success)]">{notice}</p> : null}
      {error ? <p role="alert" className="type-sm text-[var(--danger)]">{error}</p> : null}
      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Policy registry version</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          The approved baseline is enforced by Edge authentication: MFA is mandatory, sessions are age-limited, privileged access requires approval, and policy activation requires a different approver.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Policy code</span>
            <input className={fieldControlClass} value={code} readOnly aria-readonly="true" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Name</span>
            <input className={fieldControlClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={160} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Effective from (optional)</span>
            <input className={fieldControlClass} type="datetime-local" value={effectiveAt} onChange={(e) => setEffectiveAt(e.target.value)} />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="type-xs text-[var(--text-muted)]">Description</span>
            <textarea className={fieldControlClass} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={1000} />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="type-xs text-[var(--text-muted)]">Policy document (JSON object)</span>
            <textarea className={`${fieldControlClass} font-mono`} value={policyJson} onChange={(e) => setPolicyJson(e.target.value)} rows={8} spellCheck={false} />
          </label>
          <EdgePermissionGate permission="iam:policies:manage">
            <Button disabled={!code.trim() || !name.trim() || createVersion.isPending} loading={createVersion.isPending} onClick={() => createVersion.mutate()}>
              Save draft version
            </Button>
          </EdgePermissionGate>
        </div>
      </section>
      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Policy versions and approvals</h2>
        {policiesQuery.isPending ? <EdgeLoadingState /> : null}
        {policiesQuery.isError ? <EdgeErrorState description={message(policiesQuery.error)} onRetry={() => void policiesQuery.refetch()} /> : null}
        {policiesQuery.isSuccess && policiesQuery.data.length === 0 ? (
          <EdgeEmptyState title="No IAM policy records" description="Create a documented draft to begin controlled policy versioning." />
        ) : null}
        {policiesQuery.isSuccess && policiesQuery.data.length > 0 ? (
          <ul className="divide-y divide-[var(--border)]">
            {policiesQuery.data.map((policy) => (
              <li key={policy.id} className="flex flex-wrap items-start justify-between gap-3 py-4 type-sm">
                <div>
                  <p className="font-medium">{policy.name ?? policy.code ?? policy.id}</p>
                  <p className="font-mono text-[var(--text-muted)]">
                    {policy.code ?? policy.id} · draft v{policy.current_version ?? "?"} · {policy.status ?? "UNKNOWN"}
                    {policy.active_version ? ` · enforced v${policy.active_version}` : ""}
                  </p>
                  <p className="text-[var(--text-secondary)]">{policy.description || "No description"}</p>
                  <p className="text-[var(--text-muted)]">
                    {policy.effective_at ? `Effective ${new Date(policy.effective_at).toLocaleString()}` : "No effective date"}
                    {policy.created_by ? ` · created by ${policy.created_by}` : ""}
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
                      Activate (second approver)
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
