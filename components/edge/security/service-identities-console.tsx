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
  return "La requête a échoué";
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
        throw new Error("Utilisez un identifiant en majuscules de 3 à 64 caractères pour le code.");
      }
      if (!name.trim()) throw new Error("Le nom de l’identité de service est obligatoire.");
      const expiry = expiresAt ? new Date(expiresAt) : null;
      if (expiry && (!Number.isFinite(expiry.getTime()) || expiry <= new Date())) {
        throw new Error("L’expiration de l’identité doit être une date et une heure futures.");
      }
      const requestedPermissions = parseList(permissionCodes);
      if (
        requestedPermissions.length !== 1 ||
        requestedPermissions[0] !== "platform:workflow:worker"
      ) {
        throw new Error(
          "Les jetons de service sont actuellement limités à platform:workflow:worker.",
        );
      }
      if (parseList(resourceScopes).length === 0) {
        throw new Error("Ajoutez au moins un périmètre de gestionnaire de workflow enregistré.");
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
          ? "Identité de service créée. Copiez son secret client maintenant ; il ne sera plus affiché."
          : "Identité de service créée, mais le secret client à usage unique n’a pas été renvoyé. Vérifiez la réponse du backend avant de distribuer des identifiants.",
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
            ? "Identité de service révoquée et désactivée ; une ou plusieurs anciennes références de secret doivent encore être nettoyées. Relancez la révocation pour relancer le nettoyage."
            : "Identité de service révoquée."
          : "Identité de service suspendue.",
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
      setNotice("Identité de service activée.");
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
      if (!credentialForId) throw new Error("Sélectionnez une identité active.");
      const expiry = credentialExpiry ? new Date(credentialExpiry) : null;
      if (
        expiry &&
        (!Number.isFinite(expiry.getTime()) || expiry <= new Date())
      ) {
        throw new Error("L’expiration de l’identifiant doit être une date et une heure futures.");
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
            ? "Secret client renouvelé. Copiez la nouvelle valeur maintenant. Une ou plusieurs anciennes références de secret doivent encore être nettoyées."
            : "Secret client renouvelé. Copiez la nouvelle valeur maintenant ; l’ancien secret n’est plus valide."
          : "Secret client renouvelé, mais le secret à usage unique n’a pas été renvoyé. Vérifiez la réponse du backend.",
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
        La liste des identités de service nécessite platform:administrators:read.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-4)]">
      {notice ? <p role="status" className="type-sm text-[var(--success)]">{notice}</p> : null}
      {error ? <p role="alert" className="type-sm text-[var(--danger)]">{error}</p> : null}
      {oneTimeCredential ? (
        <section
          aria-label="Identifiant client de service à usage unique"
          className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--warning)] bg-[var(--bg-surface)] p-[var(--space-5)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="type-md font-semibold">Copiez le secret client maintenant</h2>
              <p className="type-sm text-[var(--text-secondary)]">
                Ce secret n’est affiché qu’une fois et n’est pas stocké dans la console. Conservez-le en lieu sûr avant de fermer ce panneau.
              </p>
              <p className="type-xs text-[var(--text-muted)]">Identité : {oneTimeCredential.identityId}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setOneTimeCredential(null)}>
              Fermer
            </Button>
          </div>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">ID client</span>
            <input className={fieldControlClass} readOnly value={oneTimeCredential.clientId} />
          </label>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Secret client</span>
            <input className={fieldControlClass} readOnly value={oneTimeCredential.clientSecret} autoComplete="off" />
          </label>
        </section>
      ) : null}

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Enregistrer une identité de service</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Provisionnez un client Keycloak confidentiel, stockez son secret dans le gestionnaire de secrets configuré et copiez le secret une seule fois après la création. Les jetons de service sont limités aux exécutants de workflow et aux clés de gestionnaires enregistrées sélectionnées ci-dessous.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Code</span>
            <input className={fieldControlClass} value={code} onChange={(e) => setCode(e.target.value)} maxLength={64} placeholder="BILLING_WORKER" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Nom</span>
            <input className={fieldControlClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={160} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">ID de l’administrateur responsable (facultatif)</span>
            <input className={fieldControlClass} value={ownerId} onChange={(e) => setOwnerId(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Expiration (facultatif)</span>
            <input className={fieldControlClass} type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Périmètres OAuth (séparés par des virgules)</span>
            <input className={fieldControlClass} value={scopes} onChange={(e) => setScopes(e.target.value)} placeholder="jobs:read,jobs:write" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Codes de permission (séparés par des virgules)</span>
            <input className={fieldControlClass} value={permissionCodes} onChange={(e) => setPermissionCodes(e.target.value)} placeholder="platform:workflow:worker" />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Clés de gestionnaires de workflow autorisées (séparées par des virgules)</span>
            <input className={fieldControlClass} value={resourceScopes} onChange={(e) => setResourceScopes(e.target.value)} placeholder="noop:checkpoint" />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="type-xs text-[var(--text-muted)]">Finalité</span>
            <textarea className={fieldControlClass} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={1000} />
          </label>
          <EdgePermissionGate permission="iam:service-identities:create">
            <Button disabled={!code.trim() || !name.trim() || !resourceScopes.trim() || createIdentity.isPending} loading={createIdentity.isPending} onClick={() => createIdentity.mutate()}>
              Créer une identité de service
            </Button>
          </EdgePermissionGate>
        </div>
      </section>

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Identités enregistrées</h2>
        {identitiesQuery.isPending ? <EdgeLoadingState /> : null}
        {identitiesQuery.isError ? <EdgeErrorState description={message(identitiesQuery.error)} onRetry={() => void identitiesQuery.refetch()} /> : null}
        {identitiesQuery.isSuccess && identitiesQuery.data.length === 0 ? (
          <EdgeEmptyState title="Aucune identité de service" description="Créez une identité non humaine avec un responsable désigné et un accès borné." />
        ) : null}
        {identitiesQuery.isSuccess && identitiesQuery.data.length > 0 ? (
          <ul className="divide-y divide-[var(--border)]">
            {identitiesQuery.data.map((identity) => (
              <li key={identity.id} className="space-y-3 py-4 type-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{identity.name ?? identity.code ?? identity.id}</p>
                    <p className="font-mono text-[var(--text-muted)]">{identity.code ?? identity.id}</p>
                    <p className="text-[var(--text-secondary)]">{identity.description || "Finalité non documentée"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{identity.status ?? "UNKNOWN"}</span>
                    <EdgePermissionGate permission="iam:service-identities:manage">
                      {identity.status === "ACTIVE" ? (
                        <Button size="sm" variant="outline" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: identity.id, action: "suspend" })}>Suspendre</Button>
                      ) : null}
                      {identity.status === "SUSPENDED" ? (
                        <Button size="sm" variant="outline" disabled={activateIdentity.isPending} loading={activateIdentity.isPending} onClick={() => activateIdentity.mutate(identity.id)}>Activer</Button>
                      ) : null}
                      {identity.status === "REVOKED" ? (
                        <Button size="sm" variant="outline" disabled={changeStatus.isPending} loading={changeStatus.isPending} onClick={() => changeStatus.mutate({ id: identity.id, action: "revoke" })}>
                          Relancer le nettoyage des secrets
                        </Button>
                      ) : (
                        <Button size="sm" variant="danger" disabled={changeStatus.isPending} onClick={() => {
                          if (window.confirm("Révoquer cette identité et toutes ses références d’identifiants actives ?")) {
                            changeStatus.mutate({ id: identity.id, action: "revoke" });
                          }
                        }}>Révoquer</Button>
                      )}
                    </EdgePermissionGate>
                  </div>
                </div>
                <dl className="grid gap-2 text-[var(--text-secondary)] sm:grid-cols-2">
                  <div><dt className="font-medium">Responsable</dt><dd>{identity.owner_administrator_id || "Non affecté"}</dd></div>
                  <div><dt className="font-medium">Expire le</dt><dd>{identity.expires_at ? new Date(identity.expires_at).toLocaleString() : "Sans expiration"}</dd></div>
                  <div><dt className="font-medium">Périmètres OAuth</dt><dd>{identity.oauth_scopes?.join(", ") || "Rien d’enregistré"}</dd></div>
                  <div><dt className="font-medium">Codes de permission</dt><dd>{identity.permission_codes?.join(", ") || "Rien d’enregistré"}</dd></div>
                  <div><dt className="font-medium">Périmètres de ressources</dt><dd>{identity.resource_scopes?.join(", ") || "Aucun périmètre de jeton machine"}</dd></div>
                </dl>
                <div>
                  <p className="font-medium">Métadonnées des identifiants (les références ne sont jamais affichées)</p>
                  {(identity.credentials ?? []).length ? (
                    <ul className="mt-1 space-y-1">
                      {(identity.credentials ?? []).map((credential, index) => (
                        <li key={String(credential.id ?? index)}>
                          {String(credential.name ?? "Identifiant")} · {String(credential.status ?? "UNKNOWN")}
                          {credential.expires_at ? ` · expire le ${new Date(String(credential.expires_at)).toLocaleString()}` : ""}
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-[var(--text-muted)]">Aucune métadonnée d’identifiant.</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Renouveler un secret client Keycloak</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Le renouvellement invalide l’ancien identifiant, enregistre le nouveau secret dans le gestionnaire de secrets configuré et l’affiche une seule fois.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Identité</span>
            <select className={fieldControlClass} value={credentialForId} onChange={(e) => setCredentialForId(e.target.value)}>
              <option value="">Sélectionnez une identité active ou suspendue</option>
              {(identitiesQuery.data ?? []).filter((item) => item.status === "ACTIVE" || item.status === "SUSPENDED").map((item) => (
                <option key={item.id} value={item.id}>{item.name ?? item.code ?? item.id}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Expiration de l’identifiant (facultatif)</span>
            <input className={fieldControlClass} type="datetime-local" value={credentialExpiry} onChange={(e) => setCredentialExpiry(e.target.value)} />
          </label>
          <EdgePermissionGate permission="iam:service-identities:manage">
            <Button disabled={!credentialForId || rotateCredential.isPending} loading={rotateCredential.isPending} onClick={() => rotateCredential.mutate()}>
              Renouveler le secret client
            </Button>
          </EdgePermissionGate>
        </div>
      </section>
    </div>
  );
}
