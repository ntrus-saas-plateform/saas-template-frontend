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

type ServiceIdentityRow = Record<string, unknown> & {
  id: string;
  code?: string;
  name?: string;
  description?: string | null;
  status?: string;
  owner_administrator_id?: string | null;
  oauth_scopes?: string[];
  permission_codes?: string[];
  resource_scopes?: string[];
  expires_at?: string | null;
  credentials?: Array<Record<string, unknown>>;
};

function message(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Request failed";
}

function parseList(value: string): string[] {
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
}

type OneTimeCredential = {
  identityId: string;
  clientId: string;
  clientSecret: string;
  cleanupPending: boolean;
};

function extractOneTimeCredential(
  result: unknown,
): OneTimeCredential | null {
  if (!result || typeof result !== "object" || !("data" in result)) return null;
  const data = result.data;
  if (
    !data ||
    typeof data !== "object" ||
    !("clientId" in data) ||
    !("clientSecret" in data) ||
    !("id" in data) ||
    typeof data.id !== "string" ||
    typeof data.clientId !== "string" ||
    typeof data.clientSecret !== "string"
  )
    return null;
  return {
    identityId: data.id,
    clientId: data.clientId,
    clientSecret: data.clientSecret,
    cleanupPending:
      "secretCleanupPending" in data && data.secretCleanupPending === true,
  };
}

export function ServiceIdentitiesConsole() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:administrators:read");
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [scopes, setScopes] = useState("");
  const [permissionCodes, setPermissionCodes] = useState("");
  const [resourceScopes, setResourceScopes] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [credentialExpiry, setCredentialExpiry] = useState("");
  const [credentialForId, setCredentialForId] = useState("");
  const [oneTimeCredential, setOneTimeCredential] =
    useState<OneTimeCredential | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const identitiesQuery = useQuery({
    queryKey: ["edge", "iam", "service-identities"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listIamServiceIdentities();
      return data as ServiceIdentityRow[];
    },
  });
  const refresh = async () =>
    queryClient.invalidateQueries({
      queryKey: ["edge", "iam", "service-identities"],
    });
  const createIdentity = useMutation({
    onMutate: () => setOneTimeCredential(null),
    mutationFn: async () => {
      const normalizedCode = code.trim().toUpperCase();
      if (!/^[A-Z][A-Z0-9_]{2,63}$/.test(normalizedCode)) {
        throw new Error("Use a 3–64 character uppercase identifier for the code.");
      }
      if (!name.trim()) throw new Error("Service identity name is required.");
      const expiry = expiresAt ? new Date(expiresAt) : null;
      if (expiry && (!Number.isFinite(expiry.getTime()) || expiry <= new Date())) {
        throw new Error("Identity expiration must be a future date and time.");
      }
      const requestedPermissions = parseList(permissionCodes);
      if (
        requestedPermissions.length !== 1 ||
        requestedPermissions[0] !== "platform:workflow:worker"
      ) {
        throw new Error(
          "Service tokens are currently restricted to platform:workflow:worker.",
        );
      }
      if (parseList(resourceScopes).length === 0) {
        throw new Error("Add at least one registered workflow handler scope.");
      }
      const result = await edgeApi.createIamServiceIdentity({
        code: normalizedCode,
        name: name.trim(),
        description: description.trim() || null,
        ownerAdministratorId: ownerId.trim() || null,
        oauthScopes: parseList(scopes),
        permissionCodes: requestedPermissions,
        resourceScopes: parseList(resourceScopes),
        expiresAt: expiry?.toISOString() ?? null,
      });
      const credential = extractOneTimeCredential(result);
      setOneTimeCredential(credential);
      return {
        secretReturned: credential !== null,
        cleanupPending: credential?.cleanupPending ?? false,
      };
    },
    onSuccess: async ({ secretReturned }) => {
      setCode("");
      setName("");
      setDescription("");
      setOwnerId("");
      setScopes("");
      setPermissionCodes("");
      setResourceScopes("");
      setExpiresAt("");
      setError(null);
      setNotice(
        secretReturned
          ? "Service identity created. Copy its client secret now; it will not be shown again."
          : "Service identity created, but the one-time client secret was not returned. Verify the backend response before distributing credentials.",
      );
      await refresh();
    },
    onError: (reason) => {
      setNotice(null);
      setError(message(reason));
    },
  });
  const changeStatus = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "suspend" | "revoke" }) =>
      action === "suspend"
        ? edgeApi.suspendIamServiceIdentity(id)
        : edgeApi.revokeIamServiceIdentity(id),
    onSuccess: async (result, variables) => {
      const cleanupPending =
        result &&
        typeof result === "object" &&
        "data" in result &&
        result.data &&
        typeof result.data === "object" &&
        "secretCleanupPending" in result.data &&
        result.data.secretCleanupPending === true;
      setError(null);
      setNotice(
        variables.action === "revoke"
          ? cleanupPending
            ? "Service identity revoked and disabled; one or more old secret references still require cleanup. Retry revoke to retry cleanup."
            : "Service identity revoked."
          : "Service identity suspended.",
      );
      await refresh();
    },
    onError: (reason) => {
      setNotice(null);
      setError(message(reason));
    },
  });
  const activateIdentity = useMutation({
    mutationFn: (id: string) => edgeApi.activateIamServiceIdentity(id),
    onSuccess: async () => {
      setError(null);
      setNotice("Service identity activated.");
      await refresh();
    },
    onError: (reason) => {
      setNotice(null);
      setError(message(reason));
    },
  });
  const rotateCredential = useMutation({
    onMutate: () => setOneTimeCredential(null),
    mutationFn: async () => {
      if (!credentialForId) throw new Error("Select an active identity.");
      const expiry = credentialExpiry ? new Date(credentialExpiry) : null;
      if (
        expiry &&
        (!Number.isFinite(expiry.getTime()) || expiry <= new Date())
      ) {
        throw new Error("Credential expiration must be a future date and time.");
      }
      const result = await edgeApi.rotateIamServiceCredential(credentialForId, {
        expiresAt: expiry?.toISOString() ?? null,
      });
      const credential = extractOneTimeCredential(result);
      setOneTimeCredential(credential);
      return {
        secretReturned: credential !== null,
        cleanupPending: credential?.cleanupPending ?? false,
      };
    },
    onSuccess: async ({ secretReturned, cleanupPending }) => {
      setCredentialForId("");
      setCredentialExpiry("");
      setError(null);
      setNotice(
        secretReturned
          ? cleanupPending
            ? "Client secret rotated. Copy the new value now. One or more superseded secret references still require cleanup."
            : "Client secret rotated. Copy the new value now; the previous secret is no longer valid."
          : "Client secret rotated, but the one-time secret was not returned. Verify the backend response.",
      );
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
        Listing service identities requires platform:administrators:read.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-4)]">
      {notice ? <p role="status" className="type-sm text-[var(--success)]">{notice}</p> : null}
      {error ? <p role="alert" className="type-sm text-[var(--danger)]">{error}</p> : null}
      {oneTimeCredential ? (
        <section
          aria-label="One-time service client credential"
          className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--warning)] bg-[var(--bg-surface)] p-[var(--space-5)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="type-md font-semibold">Copy the client secret now</h2>
              <p className="type-sm text-[var(--text-secondary)]">
                This secret is shown once and is not stored in the console. Store it securely before dismissing this panel.
              </p>
              <p className="type-xs text-[var(--text-muted)]">Identity: {oneTimeCredential.identityId}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setOneTimeCredential(null)}>
              Dismiss
            </Button>
          </div>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Client ID</span>
            <input className={fieldControlClass} readOnly value={oneTimeCredential.clientId} />
          </label>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Client secret</span>
            <input className={fieldControlClass} readOnly value={oneTimeCredential.clientSecret} autoComplete="off" />
          </label>
        </section>
      ) : null}

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Register a service identity</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Provision a confidential Keycloak client, store its secret in the configured secret manager, and copy the secret once after creation. Service tokens are limited to workflow workers and the registered handler keys selected below.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Code</span>
            <input className={fieldControlClass} value={code} onChange={(e) => setCode(e.target.value)} maxLength={64} placeholder="BILLING_WORKER" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Name</span>
            <input className={fieldControlClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={160} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Owner administrator ID (optional)</span>
            <input className={fieldControlClass} value={ownerId} onChange={(e) => setOwnerId(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Expires (optional)</span>
            <input className={fieldControlClass} type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">OAuth scopes (comma-separated)</span>
            <input className={fieldControlClass} value={scopes} onChange={(e) => setScopes(e.target.value)} placeholder="jobs:read,jobs:write" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Permission codes (comma-separated)</span>
            <input className={fieldControlClass} value={permissionCodes} onChange={(e) => setPermissionCodes(e.target.value)} placeholder="platform:workflow:worker" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Allowed workflow handler keys (comma-separated)</span>
            <input className={fieldControlClass} value={resourceScopes} onChange={(e) => setResourceScopes(e.target.value)} placeholder="noop:checkpoint" />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="type-xs text-[var(--text-muted)]">Purpose</span>
            <textarea className={fieldControlClass} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={1000} />
          </label>
          <EdgePermissionGate permission="iam:service-identities:create">
            <Button disabled={!code.trim() || !name.trim() || !resourceScopes.trim() || createIdentity.isPending} loading={createIdentity.isPending} onClick={() => createIdentity.mutate()}>
              Create service identity
            </Button>
          </EdgePermissionGate>
        </div>
      </section>

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Registered identities</h2>
        {identitiesQuery.isPending ? <EdgeLoadingState /> : null}
        {identitiesQuery.isError ? <EdgeErrorState description={message(identitiesQuery.error)} onRetry={() => void identitiesQuery.refetch()} /> : null}
        {identitiesQuery.isSuccess && identitiesQuery.data.length === 0 ? (
          <EdgeEmptyState title="No service identities" description="Create a non-human identity with an accountable owner and bounded access." />
        ) : null}
        {identitiesQuery.isSuccess && identitiesQuery.data.length > 0 ? (
          <ul className="divide-y divide-[var(--border)]">
            {identitiesQuery.data.map((identity) => (
              <li key={identity.id} className="space-y-3 py-4 type-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{identity.name ?? identity.code ?? identity.id}</p>
                    <p className="font-mono text-[var(--text-muted)]">{identity.code ?? identity.id}</p>
                    <p className="text-[var(--text-secondary)]">{identity.description || "Purpose not documented"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{identity.status ?? "UNKNOWN"}</span>
                    <EdgePermissionGate permission="iam:service-identities:manage">
                      {identity.status === "ACTIVE" ? (
                        <Button size="sm" variant="outline" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: identity.id, action: "suspend" })}>Suspend</Button>
                      ) : null}
                      {identity.status === "SUSPENDED" ? (
                        <Button size="sm" variant="outline" disabled={activateIdentity.isPending} loading={activateIdentity.isPending} onClick={() => activateIdentity.mutate(identity.id)}>Activate</Button>
                      ) : null}
                      {identity.status === "REVOKED" ? (
                        <Button size="sm" variant="outline" disabled={changeStatus.isPending} loading={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: identity.id, action: "revoke" })}>
                          Retry secret cleanup
                        </Button>
                      ) : (
                        <Button size="sm" variant="danger" disabled={changeStatus.isPending} onClick={() => {
                          if (window.confirm("Revoke this identity and all its active credential references?")) {
                            changeStatus.mutate({ id: identity.id, action: "revoke" });
                          }
                        }}>Revoke</Button>
                      )}
                    </EdgePermissionGate>
                  </div>
                </div>
                <dl className="grid gap-2 text-[var(--text-secondary)] sm:grid-cols-2">
                  <div><dt className="font-medium">Owner</dt><dd>{identity.owner_administrator_id || "Unassigned"}</dd></div>
                  <div><dt className="font-medium">Expires</dt><dd>{identity.expires_at ? new Date(identity.expires_at).toLocaleString() : "No expiry"}</dd></div>
                  <div><dt className="font-medium">OAuth scopes</dt><dd>{identity.oauth_scopes?.join(", ") || "None recorded"}</dd></div>
                  <div><dt className="font-medium">Permission codes</dt><dd>{identity.permission_codes?.join(", ") || "None recorded"}</dd></div>
                  <div><dt className="font-medium">Resource scopes</dt><dd>{identity.resource_scopes?.join(", ") || "No machine-token scope"}</dd></div>
                </dl>
                <div>
                  <p className="font-medium">Credential metadata (references are never shown)</p>
                  {(identity.credentials ?? []).length ? (
                    <ul className="mt-1 space-y-1">
                      {(identity.credentials ?? []).map((credential, index) => (
                        <li key={String(credential.id ?? index)}>
                          {String(credential.name ?? "Credential")} · {String(credential.status ?? "UNKNOWN")}
                          {credential.expires_at ? ` · expires ${new Date(String(credential.expires_at)).toLocaleString()}` : ""}
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-[var(--text-muted)]">No credential metadata.</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Rotate a Keycloak client secret</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Rotation invalidates the previous credential, persists the new secret in the configured secret manager, and displays it once.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Identity</span>
            <select className={fieldControlClass} value={credentialForId} onChange={(e) => setCredentialForId(e.target.value)}>
              <option value="">Select an active or suspended identity</option>
              {(identitiesQuery.data ?? []).filter((item) => item.status === "ACTIVE" || item.status === "SUSPENDED").map((item) => (
                <option key={item.id} value={item.id}>{item.name ?? item.code ?? item.id}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Credential expires (optional)</span>
            <input className={fieldControlClass} type="datetime-local" value={credentialExpiry} onChange={(e) => setCredentialExpiry(e.target.value)} />
          </label>
          <EdgePermissionGate permission="iam:service-identities:manage">
            <Button disabled={!credentialForId || rotateCredential.isPending} loading={rotateCredential.isPending} onClick={() => rotateCredential.mutate()}>
              Rotate client secret
            </Button>
          </EdgePermissionGate>
        </div>
      </section>
    </div>
  );
}
