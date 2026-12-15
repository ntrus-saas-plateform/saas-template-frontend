"use client";

import { Suspense, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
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
import { BackLink } from "@/components/ui/back-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeAdministrator } from "@/types/edge";
import { AdministratorSessionsPanel } from "@/components/edge/security/administrator-sessions-panel";
import { AdministratorActivityPanel } from "@/components/edge/security/administrator-activity-panel";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "La requête a échoué";
}

type TabId =
  | "profile"
  | "lifecycle"
  | "memberships"
  | "permissions"
  | "roles"
  | "sessions"
  | "activity";

const TABS: { id: TabId; label: string }[] = [
  { id: "profile", label: "Profil" },
  { id: "lifecycle", label: "Cycle de vie" },
  { id: "memberships", label: "Appartenances" },
  { id: "permissions", label: "Permissions" },
  { id: "roles", label: "Rôles" },
  { id: "sessions", label: "Sessions" },
  { id: "activity", label: "Activité" },
];

const ADMIN_DETAIL_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const ADMIN_DETAIL_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Identité", itemIds: ["profile"] },
  { title: "Gouvernance", itemIds: ["lifecycle", "memberships"] },
  { title: "Autorisation", itemIds: ["permissions", "roles"] },
  { title: "Sécurité et audit", itemIds: ["sessions", "activity"] },
];

const ROLE_ASSIGNMENTS_PAGE_SIZE = 10;

export default function EdgeAdministratorDetailPage() {
  return (
    <Suspense
      fallback={<EdgeLoadingState label="Chargement de l’espace administrateurs…" />}
    >
      <EdgeAdministratorDetailStudio />
    </Suspense>
  );
}

function EdgeAdministratorDetailStudio() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:administrators:read");
  const qc = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<TabId>(
    "profile",
    ADMIN_DETAIL_SECTION_IDS,
  );
  const [reason, setReason] = useState("");
  const [membershipReason, setMembershipReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [roleId, setRoleId] = useState("");
  const [roleExpiresOn, setRoleExpiresOn] = useState("");
  const [roleExpiresTime, setRoleExpiresTime] = useState("");
  const [assignmentPage, setAssignmentPage] = useState(0);
  const [membershipId, setMembershipId] = useState("");
  const [membershipVerticalId, setMembershipVerticalId] = useState("");
  const [permissionVerticalId, setPermissionVerticalId] = useState("");

  const query = useQuery({
    queryKey: ["edge", "administrators", id],
    enabled: allowed && Boolean(id),
    queryFn: async () => {
      const { data } = await edgeApi.getAdministrator(id);
      return data;
    },
  });

  const membershipsQ = useQuery({
    queryKey: ["edge", "administrators", id, "memberships"],
    enabled:
      allowed &&
      Boolean(id) &&
      hasEdgePermission(permissions, "membership:read"),
    queryFn: async () => {
      const { data } = await edgeApi.listAdministratorMemberships(id);
      return data ?? [];
    },
  });

  const permsQ = useQuery({
    queryKey: [
      "edge",
      "administrators",
      id,
      "effective-permissions",
      permissionVerticalId,
    ],
    enabled:
      allowed &&
      Boolean(id) &&
      hasEdgePermission(permissions, "authorization:roles:read"),
    queryFn: async () => {
      const { data } = await edgeApi.getAdministratorEffectivePermissions(
        id,
        permissionVerticalId || undefined,
      );
      return data;
    },
  });

  const rolesQ = useQuery({
    queryKey: ["edge", "roles"],
    enabled: hasEdgePermission(permissions, "authorization:roles:read"),
    queryFn: async () => {
      const { data } = await edgeApi.listEdgeRoles();
      return data ?? [];
    },
  });

  const assignmentsQ = useQuery({
    queryKey: ["edge", "administrators", id, "role-assignments"],
    enabled:
      allowed &&
      Boolean(id) &&
      hasEdgePermission(permissions, "authorization:roles:read"),
    queryFn: async () => {
      const { data } = await edgeApi.listAdministratorRoleAssignments(id);
      return data ?? [];
    },
  });

  const verticalsQ = useQuery({
    queryKey: ["edge", "verticals", "administrator-detail"],
    enabled: allowed && Boolean(id),
    queryFn: async () => {
      const { data } = await edgeApi.listVerticals("limit=100");
      return data ?? [];
    },
  });

  const roleAssignments = assignmentsQ.data ?? [];
  const assignmentCount = roleAssignments.length;
  const assignmentPageCount = Math.ceil(
    assignmentCount / ROLE_ASSIGNMENTS_PAGE_SIZE,
  );
  const currentAssignmentPage = Math.min(
    assignmentPage,
    Math.max(assignmentPageCount - 1, 0),
  );
  const visibleRoleAssignments = roleAssignments.slice(
    currentAssignmentPage * ROLE_ASSIGNMENTS_PAGE_SIZE,
    (currentAssignmentPage + 1) * ROLE_ASSIGNMENTS_PAGE_SIZE,
  );

  const studioGroups: StudioSectionGroup[] = useMemo(
    () =>
      ADMIN_DETAIL_GROUPS.map((g) => ({
        title: g.title,
        items: g.itemIds
          .filter(
            (sid) =>
              sid !== "sessions" ||
              hasEdgePermission(permissions, "security:sessions:read"),
          )
          .filter(
            (sid) =>
              sid !== "activity" ||
              hasEdgePermission(permissions, "audit:read"),
          )
          .map((sid) => {
            const t = TABS.find((x) => x.id === sid)!;
            return { id: t.id, label: t.label };
          }),
      })).filter((group) => group.items.length > 0),
    [permissions],
  );

  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: ["edge", "administrators", id] });
    await qc.invalidateQueries({
      queryKey: ["edge", "administrators", id, "memberships"],
    });
    await qc.invalidateQueries({
      queryKey: ["edge", "administrators", id, "effective-permissions"],
    });
    await qc.invalidateQueries({
      queryKey: ["edge", "administrators", id, "role-assignments"],
    });
    await qc.invalidateQueries({ queryKey: ["edge", "administrators"] });
  };

  const lifecycle = useMutation({
    mutationFn: async (action: "suspend" | "reinstate" | "deactivate") => {
      if (action === "suspend")
        return edgeApi.suspendAdministrator(id, reason || undefined);
      if (action === "reinstate") return edgeApi.reinstateAdministrator(id);
      return edgeApi.deactivateAdministrator(id, reason || undefined);
    },
    onSuccess: async (_r, action) => {
      setErr(null);
      setMsg(`Administrateur ${action} succeeded.`);
      setReason("");
      await invalidate();
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const assignRole = useMutation({
    mutationFn: async () => {
      const selectedRole = rolesQ.data?.find((role) => role.id === roleId);
      if (!selectedRole) throw new Error("Sélectionnez un rôle actif.");
      if (roleExpiresOn && !roleExpiresTime) {
        throw new Error("Sélectionnez une heure d’expiration.");
      }
      const expiresAt = roleExpiresOn
        ? new Date(`${roleExpiresOn}T${roleExpiresTime}`).toISOString()
        : null;
      if (selectedRole.scope === "VERTICAL") {
        const membership = membershipsQ.data?.find(
          (item) =>
            item.id === membershipId && item.status?.toUpperCase() === "ACTIVE",
        );
        if (!membership)
          throw new Error("Sélectionnez une appartenance active à une verticale.");
        return edgeApi.assignEdgeRole({
          administratorId: id,
          roleId,
          membershipId: membership.id,
          scopeVerticalId: membership.verticalId,
          expiresAt,
        });
      }
      return edgeApi.assignEdgeRole({
        administratorId: id,
        roleId,
        expiresAt,
      });
    },
    onSuccess: async () => {
      setErr(null);
      setMsg("Rôle attribué.");
      setRoleId("");
      setRoleExpiresOn("");
      setRoleExpiresTime("");
      setMembershipId("");
      setAssignmentPage(0);
      await invalidate();
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const revokeRole = useMutation({
    mutationFn: (assignmentId: string) =>
      edgeApi.revokeEdgeRoleAssignment(assignmentId),
    onSuccess: async () => {
      setErr(null);
      setMsg("Attribution de rôle révoquée.");
      await invalidate();
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const inviteMembership = useMutation({
    mutationFn: () => {
      if (!membershipVerticalId) throw new Error("Sélectionnez une verticale.");
      return edgeApi.inviteAdministratorToVertical(membershipVerticalId, id);
    },
    onSuccess: async () => {
      setErr(null);
      setMsg("Invitation dans la verticale envoyée.");
      setMembershipVerticalId("");
      await invalidate();
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const membershipAction = useMutation({
    mutationFn: ({
      membershipId: selectedId,
      action,
    }: {
      membershipId: string;
      action: "activate" | "suspend" | "reinstate" | "revoke";
    }) => {
      if (action === "activate")
        return edgeApi.activateAdministratorMembership(selectedId);
      if (action === "suspend")
        return edgeApi.suspendAdministratorMembership(
          selectedId,
          membershipReason || undefined,
        );
      if (action === "reinstate")
        return edgeApi.reinstateAdministratorMembership(selectedId);
      return edgeApi.revokeAdministratorMembership(
        selectedId,
        membershipReason || undefined,
      );
    },
    onSuccess: async (_result, variables) => {
      setErr(null);
      setMsg(`Appartenance ${variables.action} succeeded.`);
      setMembershipReason("");
      await invalidate();
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Nécessite platform:administrators:read." />
    );
  }

  const status = (query.data?.status ?? "").toUpperCase();

  return (
    <div className="space-y-[var(--space-5)]">
      <BackLink href="/edge/administrators" />
      {query.isPending ? <EdgeLoadingState /> : null}
      {query.isError ? (
        <EdgeErrorState
          description={
            query.error instanceof Error
              ? query.error.message
              : "Impossible de charger l’administrateur"
          }
          onRetry={() => void query.refetch()}
        />
      ) : null}
      {query.data ? (
        <EdgeStudioShell
          title={query.data.displayName ?? query.data.email ?? query.data.id}
          description={query.data.email ?? undefined}
          groups={studioGroups}
          section={tab}
          onSectionChange={(next) => setTab(next as TabId)}
          testId="edge-administrator-detail-studio"
          actions={<Badge>{query.data.status ?? "—"}</Badge>}
        >
          {msg ? <p className="type-sm text-[var(--success)]">{msg}</p> : null}
          {err ? (
            <p role="alert" className="type-sm text-[var(--danger)]">
              {err}
            </p>
          ) : null}

          {tab === "profile" ? (
            <section className="max-w-3xl space-y-[var(--space-4)]">
              <dl className="grid gap-[var(--space-3)] sm:grid-cols-2">
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">ID</dt>
                  <dd className="type-sm font-mono text-[var(--text-primary)]">
                    {query.data.id}
                  </dd>
                </div>
                {query.data.externalIdentityId ? (
                  <div>
                    <dt className="type-xs text-[var(--text-muted)]">
                      Identité externe
                    </dt>
                    <dd className="type-sm font-mono text-[var(--text-primary)]">
                      {query.data.externalIdentityId}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">E-mail</dt>
                  <dd className="type-sm text-[var(--text-primary)]">
                    {query.data.email ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">
                    Vérification de l’e-mail
                  </dt>
                  <dd className="type-sm text-[var(--text-primary)]">
                    {query.data.emailVerified ? "Vérifié" : "Non vérifié"}
                  </dd>
                </div>
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">MFA</dt>
                  <dd className="type-sm text-[var(--text-primary)]">
                    {query.data.mfaEnrolled ? "Activé" : "Non inscrit"}
                  </dd>
                </div>
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">
                    Dernier accès
                  </dt>
                  <dd className="type-sm text-[var(--text-primary)]">
                    {query.data.lastSuccessfulAccessAt
                      ? new Date(
                          query.data.lastSuccessfulAccessAt,
                        ).toLocaleString()
                      : "Jamais"}
                  </dd>
                </div>
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">Créé</dt>
                  <dd className="type-sm text-[var(--text-primary)]">
                    {query.data.createdAt
                      ? new Date(query.data.createdAt).toLocaleString()
                      : "—"}
                  </dd>
                </div>
              </dl>
              <AdministratorProfileEditor
                administrator={query.data}
                onSaved={() => {
                  setErr(null);
                  setMsg("Profil mis à jour.");
                }}
                onError={(message) => {
                  setMsg(null);
                  setErr(message);
                }}
                refresh={invalidate}
              />
            </section>
          ) : null}

          {tab === "lifecycle" ? (
            <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
              <h2 className="type-md font-semibold">Cycle de vie</h2>
              <Field label="Motif">
                <Input
                  placeholder="Facultatif pour suspendre ou désactiver"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                {status === "ACTIVE" ? (
                  <EdgePermissionGate permission="platform:administrators:suspend">
                    <Button
                      variant="outline"
                      disabled={lifecycle.isPending}
                      onClick={() => lifecycle.mutate("suspend")}
                    >
                      Suspendre
                    </Button>
                  </EdgePermissionGate>
                ) : null}
                {status === "SUSPENDED" ? (
                  <EdgePermissionGate permission="platform:administrators:suspend">
                    <>
                      <Button
                        variant="outline"
                        disabled={lifecycle.isPending}
                        onClick={() => lifecycle.mutate("suspend")}
                      >
                        Réappliquer la suspension
                      </Button>
                      <Button
                        variant="outline"
                        disabled={lifecycle.isPending}
                        onClick={() => lifecycle.mutate("reinstate")}
                      >
                        Réintégrer
                      </Button>
                    </>
                  </EdgePermissionGate>
                ) : null}
                {status !== "DEACTIVATED" ? (
                  <EdgePermissionGate permission="platform:administrators:deactivate">
                    <Button
                      variant="ghost"
                      disabled={lifecycle.isPending}
                      onClick={() => lifecycle.mutate("deactivate")}
                    >
                      Désactiver
                    </Button>
                  </EdgePermissionGate>
                ) : null}
              </div>
            </section>
          ) : null}

          {tab === "memberships" ? (
            <EdgePermissionGate
              permission="membership:read"
              fallback={
                <EdgeForbiddenState description="Nécessite membership:read." />
              }
            >
              <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <h2 className="type-md font-semibold">
                    Appartenances aux verticales
                  </h2>
                  <EdgePermissionGate permission="membership:invite">
                    <div className="flex flex-wrap items-end gap-2">
                      <Field label="Ajouter une verticale">
                        <Select
                          value={membershipVerticalId}
                          onChange={(event) =>
                            setMembershipVerticalId(event.target.value)
                          }
                        >
                          <option value="">Sélectionner une verticale…</option>
                          {(verticalsQ.data ?? [])
                            .filter(
                              (vertical) =>
                                ["ACTIVE", "READY_FOR_ACTIVATION"].includes(
                                  (vertical.status ?? "").toUpperCase(),
                                ) &&
                                !(membershipsQ.data ?? []).some(
                                  (membership) =>
                                    membership.verticalId === vertical.id &&
                                    (membership.status ?? "").toUpperCase() !==
                                      "REVOKED",
                                ),
                            )
                            .map((vertical) => (
                              <option key={vertical.id} value={vertical.id}>
                                {vertical.displayName ??
                                  vertical.name ??
                                  vertical.id}
                              </option>
                            ))}
                        </Select>
                      </Field>
                      <Button
                        disabled={
                          !membershipVerticalId || inviteMembership.isPending
                        }
                        onClick={() => inviteMembership.mutate()}
                      >
                        Inviter dans la verticale
                      </Button>
                    </div>
                  </EdgePermissionGate>
                </div>
                {membershipsQ.isLoading ? <EdgeLoadingState /> : null}
                {membershipsQ.isError ? (
                  <EdgeErrorState
                    description={errMessage(membershipsQ.error)}
                  />
                ) : null}
                {membershipsQ.isSuccess && !(membershipsQ.data ?? []).length ? (
                  <EdgeEmptyState
                    title="Aucune appartenance"
                    description="Appartenances aux verticales de cet administrateur."
                  />
                ) : null}
                <Field label="Motif de la suspension ou de la révocation">
                  <Input
                    value={membershipReason}
                    onChange={(event) =>
                      setMembershipReason(event.target.value)
                    }
                    placeholder="Facultatif"
                  />
                </Field>
                <ul className="divide-y divide-[var(--border)]">
                  {(membershipsQ.data ?? []).map((m) => (
                    <li
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 type-sm"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium">
                          {verticalsQ.data?.find(
                            (vertical) => vertical.id === m.verticalId,
                          )?.displayName ??
                            verticalsQ.data?.find(
                              (vertical) => vertical.id === m.verticalId,
                            )?.name ??
                            m.verticalId}
                        </span>
                        <span className="font-mono type-xs text-[var(--text-muted)]">
                          {m.verticalId}
                        </span>
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>{m.status ?? "—"}</Badge>
                        {(m.status ?? "").toUpperCase() === "INVITED" ? (
                          <EdgePermissionGate permission="membership:activate">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={membershipAction.isPending}
                              onClick={() =>
                                membershipAction.mutate({
                                  membershipId: m.id,
                                  action: "activate",
                                })
                              }
                            >
                              Activer
                            </Button>
                          </EdgePermissionGate>
                        ) : null}
                        {(m.status ?? "").toUpperCase() === "ACTIVE" ? (
                          <EdgePermissionGate permission="membership:suspend">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={membershipAction.isPending}
                              onClick={() =>
                                membershipAction.mutate({
                                  membershipId: m.id,
                                  action: "suspend",
                                })
                              }
                            >
                              Suspendre
                            </Button>
                          </EdgePermissionGate>
                        ) : null}
                        {(m.status ?? "").toUpperCase() === "SUSPENDED" ? (
                          <EdgePermissionGate permission="membership:reinstate">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={membershipAction.isPending}
                              onClick={() =>
                                membershipAction.mutate({
                                  membershipId: m.id,
                                  action: "reinstate",
                                })
                              }
                            >
                              Réintégrer
                            </Button>
                          </EdgePermissionGate>
                        ) : null}
                        {["INVITED", "ACTIVE", "SUSPENDED"].includes(
                          (m.status ?? "").toUpperCase(),
                        ) ? (
                          <EdgePermissionGate permission="membership:revoke">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={membershipAction.isPending}
                              onClick={() =>
                                membershipAction.mutate({
                                  membershipId: m.id,
                                  action: "revoke",
                                })
                              }
                            >
                              Révoquer
                            </Button>
                          </EdgePermissionGate>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </EdgePermissionGate>
          ) : null}

          {tab === "permissions" ? (
            <EdgePermissionGate
              permission="authorization:roles:read"
              fallback={
                <EdgeForbiddenState description="Nécessite authorization:roles:read." />
              }
            >
              <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
                <h2 className="type-md font-semibold">Permissions effectives</h2>
                <Field label="Contexte des permissions">
                  <Select
                    value={permissionVerticalId}
                    onChange={(event) =>
                      setPermissionVerticalId(event.target.value)
                    }
                  >
                    <option value="">Permissions globales uniquement</option>
                    {(membershipsQ.data ?? [])
                      .filter(
                        (membership) =>
                          (membership.status ?? "").toUpperCase() === "ACTIVE",
                      )
                      .map((membership) => {
                        const vertical = verticalsQ.data?.find(
                          (item) => item.id === membership.verticalId,
                        );
                        return (
                          <option
                            key={membership.id}
                            value={membership.verticalId}
                          >
                            {vertical?.displayName ??
                              vertical?.name ??
                              membership.verticalId}
                          </option>
                        );
                      })}
                  </Select>
                </Field>
                {permsQ.isLoading ? <EdgeLoadingState /> : null}
                {permsQ.isError ? (
                  <EdgeErrorState description={errMessage(permsQ.error)} />
                ) : null}
                {permsQ.isSuccess ? (
                  <div className="space-y-3">
                    <p className="type-xs text-[var(--text-muted)]">
                      {permissionVerticalId
                        ? "Permissions globales et de cette verticale uniquement."
                        : "Permissions globales uniquement ; les permissions de verticale ne sont jamais fusionnées entre espaces de travail."}
                    </p>
                    {permsQ.data.permissions.length ? (
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {permsQ.data.permissions.map((permission) => (
                          <li
                            key={permission}
                            className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono type-xs"
                          >
                            {permission}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <EdgeEmptyState
                        title="Aucune permission effective"
                        description="Aucun rôle actif n’accorde de permission dans ce contexte."
                      />
                    )}
                  </div>
                ) : null}
              </section>
            </EdgePermissionGate>
          ) : null}

          {tab === "roles" ? (
            <EdgePermissionGate permission="authorization:roles:read">
              <section className="space-y-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]">
                <h2 className="type-md font-semibold">Attributions de rôles</h2>
                <EdgePermissionGate permission="authorization:roles:assign">
                  <div className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-[var(--space-3)]">
                    <h3 className="type-sm font-semibold">Attribuer le rôle</h3>
                    <p className="type-xs text-[var(--text-secondary)]">
                      Attribuez un accès global ou choisissez une appartenance active pour un rôle limité à une verticale.
                    </p>
                    <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
                      <Field label="Rôle" required>
                        <Select
                          value={roleId}
                          onChange={(event) => {
                            setRoleId(event.target.value);
                            setMembershipId("");
                          }}
                          aria-label="Sélectionner un rôle"
                        >
                          <option value="">Sélectionner un rôle…</option>
                          {(rolesQ.data ?? [])
                            .filter((role) => role.isActive)
                            .map((role) => (
                              <option key={role.id} value={role.id}>
                                {role.name} ({role.scope.toLowerCase()})
                              </option>
                            ))}
                        </Select>
                      </Field>
                      {rolesQ.data?.find((role) => role.id === roleId)
                        ?.scope === "VERTICAL" ? (
                        <Field label="Appartenance active à une verticale" required>
                          <Select
                            value={membershipId}
                            onChange={(event) =>
                              setMembershipId(event.target.value)
                            }
                            aria-label="Sélectionner l’appartenance active à une verticale"
                          >
                            <option value="">Sélectionner une appartenance…</option>
                            {(membershipsQ.data ?? [])
                              .filter(
                                (membership) =>
                                  (membership.status ?? "").toUpperCase() ===
                                  "ACTIVE",
                              )
                              .map((membership) => {
                                const vertical = verticalsQ.data?.find(
                                  (item) => item.id === membership.verticalId,
                                );
                                return (
                                  <option
                                    key={membership.id}
                                    value={membership.id}
                                  >
                                    {vertical?.displayName ??
                                      vertical?.name ??
                                      membership.verticalId}
                                  </option>
                                );
                              })}
                          </Select>
                        </Field>
                      ) : null}
                      <Field label="Date d’expiration (facultatif)">
                        <Input
                          type="date"
                          value={roleExpiresOn}
                          onChange={(event) => {
                            setRoleExpiresOn(event.target.value);
                            if (!event.target.value) setRoleExpiresTime("");
                          }}
                        />
                      </Field>
                      <Field
                        label="Heure d’expiration"
                        required={Boolean(roleExpiresOn)}
                      >
                        <Input
                          type="time"
                          value={roleExpiresTime}
                          onChange={(event) =>
                            setRoleExpiresTime(event.target.value)
                          }
                          disabled={!roleExpiresOn}
                        />
                      </Field>
                    </div>
                    <Button
                      disabled={
                        !roleId ||
                        assignRole.isPending ||
                        Boolean(roleExpiresOn && !roleExpiresTime) ||
                        (rolesQ.data?.find((role) => role.id === roleId)
                          ?.scope === "VERTICAL" &&
                          !membershipId)
                      }
                      onClick={() => assignRole.mutate()}
                    >
                      {assignRole.isPending ? "Attribution…" : "Attribuer le rôle"}
                    </Button>
                  </div>
                </EdgePermissionGate>
                {assignmentsQ.isPending ? <EdgeLoadingState /> : null}
                {assignmentsQ.isError ? (
                  <EdgeErrorState
                    description={errMessage(assignmentsQ.error)}
                  />
                ) : null}
                {assignmentsQ.isSuccess && assignmentCount === 0 ? (
                  <EdgeEmptyState
                    title="Aucune attribution de rôle"
                    description="Attribuez des rôles globaux ou de verticale pour accorder des permissions Edge."
                  />
                ) : null}
                {assignmentsQ.isSuccess && assignmentCount > 0 ? (
                  <div className="space-y-[var(--space-3)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="type-sm font-semibold">
                        Attributions actuelles
                      </h3>
                      <span className="type-xs text-[var(--text-muted)]">
                        {assignmentCount} au total
                      </span>
                    </div>
                    <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-sm)] border border-[var(--border)] px-[var(--space-3)]">
                      {visibleRoleAssignments.map((assignment) => {
                        const role = rolesQ.data?.find(
                          (item) => item.id === assignment.roleId,
                        );
                        const revoked = Boolean(assignment.revokedAt);
                        return (
                          <li
                            key={assignment.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-[var(--space-3)]"
                          >
                            <span className="min-w-0">
                              <span className="block font-medium">
                                {role?.name ?? assignment.roleId}
                              </span>
                              <span className="type-xs text-[var(--text-muted)]">
                                {assignment.scopeVerticalId
                                  ? (verticalsQ.data?.find(
                                      (vertical) =>
                                        vertical.id ===
                                        assignment.scopeVerticalId,
                                    )?.displayName ??
                                    assignment.scopeVerticalId)
                                  : "Global"}
                                {assignment.expiresAt
                                  ? ` · Expire le ${new Date(
                                      assignment.expiresAt,
                                    ).toLocaleDateString()}`
                                  : ""}
                              </span>
                            </span>
                            <div className="flex items-center gap-2">
                              <Badge>{revoked ? "REVOKED" : "ASSIGNED"}</Badge>
                              {!revoked ? (
                                <EdgePermissionGate permission="authorization:roles:revoke">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={revokeRole.isPending}
                                    onClick={() =>
                                      revokeRole.mutate(assignment.id)
                                    }
                                  >
                                    Révoquer
                                  </Button>
                                </EdgePermissionGate>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    {assignmentCount > ROLE_ASSIGNMENTS_PAGE_SIZE ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="type-xs text-[var(--text-muted)]">
                          Affichage de{" "}
                          {currentAssignmentPage * ROLE_ASSIGNMENTS_PAGE_SIZE +
                            1}
                          –
                          {Math.min(
                            (currentAssignmentPage + 1) *
                              ROLE_ASSIGNMENTS_PAGE_SIZE,
                            assignmentCount,
                          )}{" "}
                          sur {assignmentCount}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={currentAssignmentPage === 0}
                            onClick={() =>
                              setAssignmentPage(currentAssignmentPage - 1)
                            }
                          >
                            Précédent
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={
                              currentAssignmentPage >= assignmentPageCount - 1
                            }
                            onClick={() =>
                              setAssignmentPage(currentAssignmentPage + 1)
                            }
                          >
                            Suivant
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>
            </EdgePermissionGate>
          ) : null}

          {tab === "sessions" ? (
            <AdministratorSessionsPanel
              administratorId={id}
              verticals={verticalsQ.data ?? []}
            />
          ) : null}
          {tab === "activity" ? (
            <AdministratorActivityPanel key={id} administratorId={id} />
          ) : null}
        </EdgeStudioShell>
      ) : null}
    </div>
  );
}

function AdministratorProfileEditor({
  administrator,
  onSaved,
  onError,
  refresh,
}: {
  administrator: EdgeAdministrator;
  onSaved: () => void;
  onError: (message: string) => void;
  refresh: () => Promise<void>;
}) {
  const [profileName, setProfileName] = useState(
    administrator.displayName ?? "",
  );
  const [profileLanguage, setProfileLanguage] = useState(
    administrator.preferredLanguage ?? "",
  );
  const [profileTimezone, setProfileTimezone] = useState(
    administrator.timezone ?? "",
  );
  const [profilePictureRef, setProfilePictureRef] = useState(
    administrator.profilePictureRef ?? "",
  );
  const [identityType, setIdentityType] = useState<
    "HUMAN" | "EXTERNAL" | "SERVICE"
  >(administrator.identityType ?? "HUMAN");
  const [department, setDepartment] = useState(administrator.department ?? "");
  const [jobTitle, setJobTitle] = useState(administrator.jobTitle ?? "");
  const [phone, setPhone] = useState(administrator.phone ?? "");
  const [managerAdministratorId, setManagerAdministratorId] = useState(
    administrator.managerAdministratorId ?? "",
  );
  const [accountExpiresAt, setAccountExpiresAt] = useState(
    administrator.accountExpiresAt
      ? administrator.accountExpiresAt.slice(0, 10)
      : "",
  );
  const [administrativeNotes, setAdministrativeNotes] = useState(
    administrator.administrativeNotes ?? "",
  );

  const updateProfile = useMutation({
    mutationFn: () =>
      edgeApi.updateAdministrator(administrator.id, {
        displayName: profileName.trim(),
        preferredLanguage: profileLanguage.trim() || undefined,
        timezone: profileTimezone.trim() || undefined,
        profilePictureRef: profilePictureRef.trim() || null,
        identityType,
        department: department.trim() || null,
        jobTitle: jobTitle.trim() || null,
        phone: phone.trim() || null,
        managerAdministratorId: managerAdministratorId.trim() || null,
        accountExpiresAt: accountExpiresAt
          ? new Date(`${accountExpiresAt}T23:59:59.000Z`).toISOString()
          : null,
        administrativeNotes: administrativeNotes.trim() || null,
      }),
    onSuccess: async () => {
      onSaved();
      await refresh();
    },
    onError: (error) => onError(errMessage(error)),
  });

  return (
    <EdgePermissionGate permission="platform:administrators:update">
      <div className="grid max-w-3xl gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)] sm:grid-cols-2">
        <Field label="Nom affiché" required>
          <Input
            value={profileName}
            onChange={(event) => setProfileName(event.target.value)}
          />
        </Field>
        <Field label="Langue préférée">
          <Select
            value={profileLanguage}
            onChange={(event) => setProfileLanguage(event.target.value)}
          >
            <option value="">Non défini</option>
            <option value="en">Anglais</option>
            <option value="fr">Français</option>
            <option value="sw">Kiswahili</option>
          </Select>
        </Field>
        <Field label="Fuseau horaire">
          <Input
            value={profileTimezone}
            onChange={(event) => setProfileTimezone(event.target.value)}
            placeholder="Africa/Nairobi"
          />
        </Field>
        <Field label="Référence de la photo de profil">
          <Input
            value={profilePictureRef}
            onChange={(event) => setProfilePictureRef(event.target.value)}
          />
        </Field>
        <Field label="Type d’identité">
          <Select
            value={identityType}
            onChange={(event) =>
              setIdentityType(
                event.target.value as "HUMAN" | "EXTERNAL" | "SERVICE",
              )
            }
          >
            <option value="HUMAN">Administrateur humain</option>
            <option value="EXTERNAL">Administrateur externe</option>
            <option value="SERVICE">Identité de service</option>
          </Select>
        </Field>
        <Field label="Service">
          <Input
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          />
        </Field>
        <Field label="Fonction">
          <Input
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
          />
        </Field>
        <Field label="Téléphone">
          <Input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </Field>
        <Field label="ID de l’administrateur responsable">
          <Input
            value={managerAdministratorId}
            onChange={(event) => setManagerAdministratorId(event.target.value)}
            placeholder="UUID de l’administrateur"
          />
        </Field>
        <Field label="Expiration du compte">
          <Input
            type="date"
            value={accountExpiresAt}
            onChange={(event) => setAccountExpiresAt(event.target.value)}
          />
        </Field>
        <Field label="Notes administratives">
          <Input
            value={administrativeNotes}
            onChange={(event) => setAdministrativeNotes(event.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Button
            disabled={!profileName.trim() || updateProfile.isPending}
            onClick={() => updateProfile.mutate()}
          >
            {updateProfile.isPending ? "Enregistrement…" : "Enregistrer le profil"}
          </Button>
        </div>
      </div>
    </EdgePermissionGate>
  );
}
