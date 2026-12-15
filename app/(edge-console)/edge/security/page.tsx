"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { fieldControlClass } from "@/components/ui/field-control";
import { StatusBadge } from "@/components/ui/status-badge";
import { NumberValue } from "@/components/ui/money-value";
import { KeyValueList } from "@/components/ui/key-value";
import {
  hasAnyEdgePermission,
  hasEdgePermission,
} from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { EdgeRoleStudio } from "@/components/edge/security/edge-role-studio";
import { AdministratorGroupsConsole } from "@/components/edge/security/administrator-groups-console";
import { AccessReviewConsole } from "@/components/edge/security/access-review-console";
import { ServiceIdentitiesConsole } from "@/components/edge/security/service-identities-console";
import { IamPolicyConsole } from "@/components/edge/security/iam-policy-console";
import {
  DelegationsPanel,
  IamNotificationsPanel,
  PrivilegedAccessPanel,
} from "@/components/edge/security/iam-governance-actions";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "La requête a échoué";
}

type TabId =
  | "sessions"
  | "mfa"
  | "emergency"
  | "delegations"
  | "audit"
  | "roles"
  | "groups"
  | "privileged"
  | "reviews"
  | "service-identities"
  | "policies"
  | "dashboard"
  | "notifications";

const TABS: { id: TabId; label: string; permission?: string }[] = [
  { id: "sessions", label: "Sessions", permission: "security:sessions:read" },
  { id: "mfa", label: "MFA", permission: "security:policies:read" },
  {
    id: "emergency",
    label: "Urgence",
    permission: "emergency-access:request",
  },
  { id: "delegations", label: "Délégations", permission: "delegation:read" },
  { id: "audit", label: "Lien d’audit" },
  { id: "roles", label: "Rôles", permission: "authorization:roles:read" },
  { id: "groups", label: "Groupes", permission: "authorization:roles:read" },
  {
    id: "privileged",
    label: "Accès privilégié",
    permission: "emergency-access:approve",
  },
  {
    id: "reviews",
    label: "Revues d’accès",
    permission: "iam:access-reviews:read",
  },
  {
    id: "service-identities",
    label: "Identités de service",
    permission: "platform:administrators:read",
  },
  {
    id: "policies",
    label: "Politiques IAM",
    permission: "security:policies:read",
  },
  { id: "notifications", label: "Notifications", permission: "audit:read" },
  { id: "dashboard", label: "Tableau de bord IAM", permission: "audit:read" },
];

const SECURITY_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const SECURITY_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Sessions", itemIds: ["sessions"] },
  { title: "Posture", itemIds: ["mfa"] },
  {
    title: "Accès",
    itemIds: ["emergency", "delegations", "privileged", "reviews"],
  },
  { title: "Automatisation des identités", itemIds: ["service-identities"] },
  { title: "Politique IAM", itemIds: ["policies", "notifications", "dashboard"] },
  { title: "Preuves", itemIds: ["audit"] },
  { title: "Gouvernance", itemIds: ["roles", "groups"] },
];

export default function EdgeSecurityPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace sécurité…" />}>
      <EdgeSecurityStudio />
    </Suspense>
  );
}

function EdgeSecurityStudio() {
  const { permissions, me } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "security:sessions:read",
      "audit:read",
      "security:policies:read",
      "authorization:roles:read",
      "iam:access-reviews:read",
      "iam:access-reviews:create",
      "iam:access-reviews:manage",
      "iam:service-identities:create",
      "iam:service-identities:manage",
      "iam:policies:manage",
    ]);
  const qc = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<TabId>(
    "sessions",
    SECURITY_SECTION_IDS,
  );
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [justification, setJustification] = useState("");

  const sessionsQ = useQuery({
    queryKey: ["edge", "security", "sessions"],
    enabled:
      allowed &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "security:sessions:read")),
    queryFn: async () => {
      const { data } = await edgeApi.listSecuritySessions();
      return data;
    },
  });

  const mfaQ = useQuery({
    queryKey: ["edge", "security", "mfa"],
    enabled:
      allowed &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "security:policies:read")),
    queryFn: async () => {
      const { data } = await edgeApi.getSecurityMfaState();
      return data;
    },
  });


  const dashboardQ = useQuery({
    queryKey: ["edge", "iam", "dashboard"],
    enabled: allowed && (!permissionKnown || hasEdgePermission(permissions, "audit:read")),
    queryFn: async () => {
      const { data } = await edgeApi.getIamDashboard();
      return data ?? {};
    },
  });

  const revokeOne = useMutation({
    mutationFn: (sessionId: string) =>
      edgeApi.revokeSecuritySession(sessionId, "console"),
    onSuccess: async () => {
      setErr(null);
      setMsg("Session révoquée.");
      await qc.invalidateQueries({
        queryKey: ["edge", "security", "sessions"],
      });
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);
  const [sessionToRevoke, setSessionToRevoke] = useState<string | null>(null);
  const revokeAll = useMutation({
    mutationFn: () =>
      edgeApi.revokeAllSecuritySessions({
        administratorId: me?.id,
        reason: "console-revoke-all",
      }),
    onSuccess: async () => {
      setErr(null);
      setMsg("Toutes les sessions ont été révoquées.");
      await qc.invalidateQueries({
        queryKey: ["edge", "security", "sessions"],
      });
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const emergency = useMutation({
    mutationFn: () =>
      edgeApi.requestEmergencyAccess({
        justification: justification.trim(),
        scope: { source: "edge-console" },
      }),
    onSuccess: () => {
      setErr(null);
      setMsg("Accès d’urgence demandé.");
      setJustification("");
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return SECURITY_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => {
          const t = TABS.find((x) => x.id === id);
          if (!t?.permission) return true;
          return (
            !permissionKnown || hasEdgePermission(permissions, t.permission)
          );
        })
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [permissionKnown, permissions]);

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Nécessite security:sessions:read." />
    );
  }

  return (
    <EdgeStudioShell
      title="Espace sécurité"
      domainLabel="Sécurité de la plateforme"
      forceMode="global"
      showContextBanner={false}
      className="space-y-[var(--space-3)]"
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as TabId)}
      testId="edge-security-studio"
      actions={
        <>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/administrators">Administrateurs →</Link>
          </Button>
          <EdgePermissionGate permission="security:sessions:revoke">
            <Button
              variant="outline"
              size="sm"
              disabled={revokeAll.isPending}
              onClick={() => setConfirmRevokeAll(true)}
            >
              Révoquer toutes les sessions
            </Button>
          </EdgePermissionGate>
        </>
      }
    >
      {msg ? <p className="type-sm text-[var(--success)]">{msg}</p> : null}
      <ConfirmDialog
        open={confirmRevokeAll}
        onOpenChange={setConfirmRevokeAll}
        title="Révoquer toutes les sessions ?"
        description="Toutes les sessions de console sont fermées, y compris la vôtre. Les administrateurs devront se reconnecter."
        confirmLabel="Tout révoquer"
        loading={revokeAll.isPending}
        onConfirm={() =>
          revokeAll.mutate(undefined, { onSettled: () => setConfirmRevokeAll(false) })
        }
      />
      <ConfirmDialog
        open={sessionToRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setSessionToRevoke(null);
        }}
        title="Révoquer cette session ?"
        description="L’administrateur qui l’utilise sera déconnecté à sa prochaine requête."
        confirmLabel="Révoquer"
        loading={revokeOne.isPending}
        onConfirm={() => {
          if (sessionToRevoke)
            revokeOne.mutate(sessionToRevoke, { onSettled: () => setSessionToRevoke(null) });
        }}
      />
      {err ? (
        <p role="alert" className="type-sm text-[var(--danger)]">
          {err}
        </p>
      ) : null}

      {tab === "sessions" ? (
        <section className="space-y-[var(--space-3)]">
          <h2 className="type-md font-semibold">Sessions de console</h2>
          {sessionsQ.isLoading ? <EdgeLoadingState /> : null}
          {sessionsQ.isError ? (
            <EdgeErrorState
              description={
                sessionsQ.error instanceof Error
                  ? sessionsQ.error.message
                  : "Impossible de charger les sessions de sécurité"
              }
              onRetry={() => void sessionsQ.refetch()}
            />
          ) : null}
          {sessionsQ.isSuccess && !sessionsQ.data.length ? (
            <EdgeEmptyState
              title="Aucune session listée"
              description="Les sessions de sécurité Edge actives apparaîtront ici lorsqu’elles sont disponibles."
            />
          ) : null}
          {sessionsQ.isSuccess && sessionsQ.data.length ? (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {sessionsQ.data.map((session) => {
                const isActive = session.status === "ACTIVE";
                const details = [
                  session.deviceName,
                  session.userAgent,
                  session.ipAddress ? `IP ${session.ipAddress}` : null,
                ].filter(Boolean);
                return (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-[var(--space-4)] py-[var(--space-3)] type-sm"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-[var(--text-primary)]">
                          {details.length ? details.join(" · ") : "Session de console"}
                        </span>
                        <StatusBadge label={session.status} />
                      </div>
                      <p className="type-xs text-[var(--text-muted)]">
                        {session.lastSeenAt
                          ? `Vu pour la dernière fois ${new Date(session.lastSeenAt).toLocaleString("fr-FR")}`
                          : `Démarrée ${new Date(session.createdAt).toLocaleString("fr-FR")}`}
                        {" · "}
                        <span className="font-mono" title={session.id}>
                          {session.id.slice(0, 8)}
                        </span>
                      </p>
                    </div>
                    <EdgePermissionGate permission="security:sessions:revoke">
                      {isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={revokeOne.isPending}
                          onClick={() => setSessionToRevoke(session.id)}
                        >
                          Révoquer
                        </Button>
                      ) : null}
                    </EdgePermissionGate>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}

      {tab === "mfa" ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold">État de la MFA</h2>
          {mfaQ.isLoading ? <EdgeLoadingState /> : null}
          {mfaQ.isError ? (
            <EdgeErrorState
              description={errMessage(mfaQ.error)}
              onRetry={() => void mfaQ.refetch()}
            />
          ) : null}
          {mfaQ.isSuccess ? <MfaPosturePanel data={mfaQ.data} /> : null}
        </section>
      ) : null}

      {tab === "emergency" ? (
        <EdgePermissionGate permission="emergency-access:request">
          <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
            <h2 className="type-md font-semibold">Accès d’urgence</h2>
            <textarea
              className={fieldControlClass}
              rows={3}
              placeholder="Justification (obligatoire)"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
            <Button
              disabled={justification.trim().length < 8 || emergency.isPending}
              onClick={() => emergency.mutate()}
            >
              Demander un accès d’urgence
            </Button>
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "delegations" ? <DelegationsPanel /> : null}

      {tab === "audit" ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold">Piste d’audit</h2>
          <p className="type-sm text-[var(--text-secondary)]">
            Les événements de sécurité et d’administration se trouvent dans la console Audit dédiée (vide / erreur / export CSV).
          </p>
          <Button asChild>
            <Link href="/edge/audit">Ouvrir l’audit →</Link>
          </Button>
        </section>
      ) : null}

      {tab === "roles" ? <EdgeRoleStudio /> : null}
      {tab === "groups" ? (
        <AdministratorGroupsConsole />
      ) : null}
      {tab === "privileged" ? <PrivilegedAccessPanel /> : null}
      {tab === "notifications" ? <IamNotificationsPanel /> : null}
      {tab === "reviews" ? (
        <AccessReviewConsole />
      ) : null}
      {tab === "service-identities" ? (
        <ServiceIdentitiesConsole />
      ) : null}
      {tab === "policies" ? (
        <IamPolicyConsole />
      ) : null}
      {tab === "dashboard" ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold">Tableau de bord IAM de la plateforme</h2>
          {dashboardQ.isLoading ? <EdgeLoadingState /> : null}
          {dashboardQ.isSuccess ? (
            <KeyValueList
              columns={2}
              items={Object.entries(dashboardQ.data)
                .filter(([key]) => key !== "administratorsByStatus")
                .map(([key, value]) => ({
                  label: key
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (c) => c.toUpperCase()),
                  value: String(
                    typeof value === "number" ? value : JSON.stringify(value),
                  ),
                }))}
            />
          ) : null}
        </section>
      ) : null}
    </EdgeStudioShell>
  );
}

function MfaPosturePanel({ data }: { data: unknown }) {
  const raw =
    data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  if (!raw || Object.keys(raw).length === 0) {
    return <p className="type-sm text-[var(--text-muted)]">Indisponible</p>;
  }
  const mfaEnrolled = raw.mfaEnrolled;
  const emailVerified = raw.emailVerified;
  const identityEnabled = raw.identityEnabled;
  const requiredActions = Array.isArray(raw.requiredActions)
    ? raw.requiredActions
    : [];

  const status =
    typeof raw.status === "string"
      ? raw.status
      : typeof raw.enforcementStatus === "string"
        ? raw.enforcementStatus
        : null;
  const enforced =
    typeof raw.enforcedForAll === "boolean"
      ? raw.enforcedForAll
      : typeof raw.required === "boolean"
        ? raw.required
        : null;
  const enrolled =
    typeof raw.enrolledCount === "number"
      ? raw.enrolledCount
      : typeof raw.enrolledAdministrators === "number"
        ? raw.enrolledAdministrators
        : null;
  const policy =
    typeof raw.policy === "string"
      ? raw.policy
      : typeof raw.policyName === "string"
        ? raw.policyName
        : null;

  const known =
    status != null ||
    enforced != null ||
    enrolled != null ||
    policy != null ||
    typeof mfaEnrolled === "boolean" ||
    typeof identityEnabled === "boolean";

  if (!known) {
    return (
      <p className="type-sm text-[var(--text-muted)]">
        Des données sur l’état de la MFA existent mais aucun champ n’est reconnu — les données brutes ne sont pas présentées comme des métriques.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-3)]">
      <div className="flex flex-wrap items-center gap-2">
        {status ? <StatusBadge status={status} label={status} /> : null}
        {enforced != null ? (
          <StatusBadge
            tone={enforced ? "success" : "warning"}
            label={enforced ? "Imposé à tous" : "Pas entièrement imposée"}
          />
        ) : null}
      </div>
      <KeyValueList
        columns={2}
        items={[
          {
            label: "Administrateurs inscrits",
            value:
              enrolled != null ? (
                <NumberValue value={enrolled} />
              ) : (
                <span className="text-[var(--text-muted)]">Indisponible</span>
              ),
          },
          {
            label: "Politique",
            value: policy ?? (
              <span className="text-[var(--text-muted)]">Indisponible</span>
            ),
          },
          {
            label: "Identité activée",
            value:
              typeof identityEnabled === "boolean"
                ? identityEnabled
                  ? "Oui"
                  : "Non"
                : "Indisponible",
          },
          {
            label: "MFA activée",
            value:
              typeof mfaEnrolled === "boolean"
                ? mfaEnrolled
                  ? "Oui"
                  : "Non"
                : "Indisponible",
          },
          {
            label: "E-mail vérifié",
            value:
              typeof emailVerified === "boolean"
                ? emailVerified
                  ? "Oui"
                  : "Non"
                : "Indisponible",
          },
          {
            label: "Actions requises",
            value: requiredActions.length ? requiredActions.join(", ") : "Aucun",
          },
        ]}
      />
    </div>
  );
}
