"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { EdgeEmptyState, EdgeErrorState, EdgeLoadingState } from "@/components/edge/states";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/data/data-table";
import type { BulkAction } from "@/components/data/bulk-action-bar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { fieldControlClass } from "@/components/ui/field-control";
import { Checkbox } from "@/components/ui/form";
import { KpiCard } from "@/components/ui/kpi-card";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Switch } from "@/components/ui/switch";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgePermission, EdgeRole, EdgeRoleScope } from "@/types/edge";

function message(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  return error instanceof Error ? error.message : "La requête a échoué";
}

function groupByModule(permissions: EdgePermission[]) {
  return permissions.reduce<Record<string, EdgePermission[]>>((groups, permission) => {
    const moduleName = permission.code.split(":")[0] ?? "other";
    (groups[moduleName] ??= []).push(permission);
    return groups;
  }, {});
}

export function EdgeRoleStudio() {
  const { permissions: actorPermissions } = useEdgePlatform();
  const queryClient = useQueryClient();
  const [editorRoleId, setEditorRoleId] = useState<string | null>(null);
  const [viewingRoleId, setViewingRoleId] = useState<string | null>(null);
  const [pendingDeleteRoles, setPendingDeleteRoles] = useState<EdgeRole[]>([]);
  const [selectionResetKey, setSelectionResetKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<EdgeRoleScope>("GLOBAL");
  const [isActive, setIsActive] = useState(true);
  const [permissionCodes, setPermissionCodes] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState<"ALL" | EdgeRoleScope>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "SYSTEM" | "CUSTOM">("ALL");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);

  const rolesQuery = useQuery({
    queryKey: ["edge", "iam", "roles"],
    queryFn: async () => (await edgeApi.listEdgeRoles()).data,
  });
  const permissionsQuery = useQuery({
    queryKey: ["edge", "iam", "permissions"],
    queryFn: async () => (await edgeApi.listEdgePermissionsCatalog()).data,
  });

  const editorRole = rolesQuery.data?.find((role) => role.id === editorRoleId) ?? null;
  const viewingRole = rolesQuery.data?.find((role) => role.id === viewingRoleId) ?? null;
  const permissionCatalog = useMemo(
    () => permissionsQuery.data ?? [],
    [permissionsQuery.data],
  );
  const availablePermissions = useMemo(() => {
    return permissionCatalog
      .filter(
        (permission) =>
          (permission.scope === "BOTH" || permission.scope === scope) &&
          (actorPermissions.includes(permission.code) ||
            permissionCodes.includes(permission.code)) &&
          `${permission.code} ${permission.description ?? ""}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [actorPermissions, permissionCatalog, permissionCodes, scope, search]);
  const assignablePermissionsByModule = useMemo(
    () =>
      groupByModule(
        permissionCatalog.filter(
          (permission) =>
            (permission.scope === "BOTH" || permission.scope === scope) &&
            actorPermissions.includes(permission.code),
        ),
      ),
    [actorPermissions, permissionCatalog, scope],
  );
  const groupedPermissions = useMemo(
    () => groupByModule(availablePermissions),
    [availablePermissions],
  );
  const assignedPermissionGroups = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const permissionCode of viewingRole?.permissionCodes ?? []) {
      const moduleName = permissionCode.split(":")[0] ?? "other";
      const codes = groups.get(moduleName) ?? [];
      codes.push(permissionCode);
      groups.set(moduleName, codes);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([moduleName, codes]) => [moduleName, codes.sort()] as const);
  }, [viewingRole?.permissionCodes]);
  const rolePermissionsByCode = useMemo(
    () => new Map(permissionCatalog.map((permission) => [permission.code, permission])),
    [permissionCatalog],
  );
  const filteredRoles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (rolesQuery.data ?? []).filter((role) => {
      const matchesSearch =
        !query ||
        `${role.name} ${role.code} ${role.description ?? ""}`.toLowerCase().includes(query);
      const matchesScope = scopeFilter === "ALL" || role.scope === scopeFilter;
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" ? role.isActive : !role.isActive);
      const matchesType =
        typeFilter === "ALL" || (typeFilter === "SYSTEM" ? role.isSystem : !role.isSystem);
      return matchesSearch && matchesScope && matchesStatus && matchesType;
    });
  }, [rolesQuery.data, search, scopeFilter, statusFilter, typeFilter]);

  const openEditor = (role: EdgeRole | null) => {
    setEditorRoleId(role?.id ?? null);
    setCreating(!role);
    setCode(role?.code ?? "");
    setName(role?.name ?? "");
    setDescription(role?.description ?? "");
    setScope(role?.scope ?? "GLOBAL");
    setIsActive(role?.isActive ?? true);
    setPermissionCodes(role?.permissionCodes ?? []);
    setSearch("");
    setError(null);
    setDialogOpen(true);
  };

  const closeEditor = () => {
    setDialogOpen(false);
    setEditorRoleId(null);
    setCreating(false);
    setCode("");
    setName("");
    setDescription("");
    setScope("GLOBAL");
    setIsActive(true);
    setPermissionCodes([]);
    setSearch("");
    setError(null);
  };

  const refreshRoles = async () => {
    await queryClient.invalidateQueries({ queryKey: ["edge", "iam", "roles"] });
  };
  const createRole = useMutation({
    mutationFn: () =>
      edgeApi.createEdgeRole({
        code,
        name: name.trim(),
        description: description.trim() || null,
        scope,
        permissionCodes,
      }),
    onSuccess: async () => {
      setNotice("Rôle personnalisé créé.");
      setOperationError(null);
      closeEditor();
      await refreshRoles();
    },
    onError: (cause) => {
      setError(message(cause));
    },
  });
  const updateRole = useMutation({
    mutationFn: () => {
      if (!editorRole) throw new Error("Sélectionnez un rôle personnalisé à modifier.");
      return edgeApi.updateEdgeRole(editorRole.id, {
        expectedVersion: editorRole.version,
        name: name.trim(),
        description: description.trim() || null,
        isActive,
        permissionCodes,
      });
    },
    onSuccess: async () => {
      setNotice("Modifications du rôle enregistrées.");
      setOperationError(null);
      closeEditor();
      await refreshRoles();
    },
    onError: async (cause) => {
      setError(message(cause));
      if (cause instanceof EdgeApiError && cause.status === 409) {
        await refreshRoles();
      }
    },
  });
  const toggleRole = useMutation({
    mutationFn: (role: EdgeRole) =>
      edgeApi.updateEdgeRole(role.id, {
        expectedVersion: role.version,
        isActive: !role.isActive,
      }),
    onSuccess: async ({ data }) => {
      setOperationError(null);
      setNotice(`${data.name} ${data.isActive ? "activated" : "deactivated"}.`);
      await refreshRoles();
    },
    onError: async (cause) => {
      setNotice(null);
      setOperationError(message(cause));
      if (cause instanceof EdgeApiError && cause.status === 409) {
        await refreshRoles();
      }
    },
  });
  const bulkStatus = useMutation({
    mutationFn: async ({
      roleIds,
      isActive,
    }: {
      roleIds: string[];
      isActive: boolean;
    }) => {
      const selectedRoles = (rolesQuery.data ?? []).filter(
        (role) => roleIds.includes(role.id) && !role.isSystem,
      );
      const targets = selectedRoles.filter((role) => role.isActive !== isActive);
      const outcomes = await Promise.allSettled(
        targets.map((role) =>
          edgeApi.updateEdgeRole(role.id, {
            expectedVersion: role.version,
            isActive,
          }),
        ),
      );
      const failures = outcomes.flatMap((outcome, index) =>
        outcome.status === "rejected"
          ? [`${targets[index].name}: ${message(outcome.reason)}`]
          : [],
      );
      return {
        isActive,
        updatedCount: targets.length - failures.length,
        failures,
      };
    },
    onSuccess: async ({ isActive, updatedCount, failures }) => {
      await refreshRoles();
      setSelectionResetKey((current) => current + 1);
      if (failures.length) {
        setNotice(null);
        setOperationError(
          `${updatedCount} rôle(s) mis à jour. Échecs : ${failures.join("; ")}`,
        );
      } else {
        setOperationError(null);
        setNotice(
          updatedCount
            ? `${updatedCount} rôle(s) personnalisé(s) ${isActive ? "activated" : "deactivated"}.`
            : `Les rôles personnalisés sélectionnés sont déjà ${isActive ? "active" : "inactive"}.`,
        );
      }
    },
    onError: (cause) => {
      setNotice(null);
      setOperationError(message(cause));
    },
  });
  const deleteRole = useMutation({
    mutationFn: async () => {
      const targets = pendingDeleteRoles.filter((role) => !role.isSystem);
      if (!targets.length) throw new Error("Sélectionnez au moins un rôle personnalisé à supprimer.");
      const outcomes = await Promise.allSettled(
        targets.map((role) => edgeApi.deleteEdgeRole(role.id)),
      );
      const failures = outcomes.flatMap((outcome, index) =>
        outcome.status === "rejected"
          ? [`${targets[index].name}: ${message(outcome.reason)}`]
          : [],
      );
      return {
        deletedCount: targets.length - failures.length,
        failures,
      };
    },
    onSuccess: async ({ deletedCount, failures }) => {
      setPendingDeleteRoles([]);
      await refreshRoles();
      setSelectionResetKey((current) => current + 1);
      if (failures.length) {
        setNotice(null);
        setOperationError(
          `${deletedCount} rôle(s) supprimé(s). Échecs : ${failures.join("; ")}`,
        );
      } else {
        setOperationError(null);
        setNotice(
          `${deletedCount} rôle personnalisé${deletedCount === 1 ? "" : "s"} deleted.`,
        );
      }
    },
    onError: (cause) => {
      setNotice(null);
      setOperationError(message(cause));
    },
  });

  if (rolesQuery.isLoading || permissionsQuery.isLoading) return <EdgeLoadingState />;
  if (rolesQuery.isError) {
    return <EdgeErrorState description={message(rolesQuery.error)} onRetry={() => void rolesQuery.refetch()} />;
  }
  if (permissionsQuery.isError) {
    return <EdgeErrorState description={message(permissionsQuery.error)} onRetry={() => void permissionsQuery.refetch()} />;
  }

  const canCreate = actorPermissions.includes("authorization:roles:create");
  const canUpdate = actorPermissions.includes("authorization:roles:update");
  const canDelete = actorPermissions.includes("authorization:roles:delete");
  const allRoles = rolesQuery.data ?? [];
  const editorPending = createRole.isPending || updateRole.isPending;
  const pending =
    editorPending || toggleRole.isPending || bulkStatus.isPending || deleteRole.isPending;
  const bulkActions: BulkAction[] = [];
  if (canUpdate) {
    bulkActions.push(
      {
        id: "activate",
        label: "Activer",
        disabled: pending,
        onClick: (roleIds) => bulkStatus.mutate({ roleIds, isActive: true }),
      },
      {
        id: "deactivate",
        label: "Désactiver",
        disabled: pending,
        onClick: (roleIds) => bulkStatus.mutate({ roleIds, isActive: false }),
      },
    );
  }
  if (canDelete) {
    bulkActions.push({
      id: "delete",
      label: "Supprimer",
      tone: "danger",
      disabled: pending,
      onClick: (roleIds) => {
        setOperationError(null);
        setNotice(null);
        setPendingDeleteRoles(
          allRoles.filter((role) => roleIds.includes(role.id) && !role.isSystem),
        );
      },
    });
  }
  const activeRoleCount = allRoles.filter((role) => role.isActive).length;
  const customRoleCount = allRoles.filter((role) => !role.isSystem).length;
  const canSubmit = name.trim().length > 0 && permissionCodes.length > 0;
  const editorDirty = creating
    ? Boolean(code || name || description || permissionCodes.length)
    : Boolean(
        editorRole &&
          (name !== editorRole.name ||
            description !== (editorRole.description ?? "") ||
            isActive !== editorRole.isActive ||
            permissionCodes.join("\0") !== editorRole.permissionCodes.join("\0")),
      );

  const roleColumns: DataTableColumn<EdgeRole>[] = [
    {
      id: "role",
      header: "Rôle",
      sortable: true,
      sortValue: (role) => role.name,
      cell: (role) => (
        <div className="min-w-[12rem]">
          <p className="font-semibold text-[var(--text-primary)]">{role.name}</p>
          <code className="mt-0.5 block break-all font-mono type-xs text-[var(--text-muted)]">
            {role.code}
          </code>
          {role.description ? (
            <p className="mt-1 max-w-md text-[var(--text-secondary)]">
              {role.description}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "type",
      header: "Type",
      sortable: true,
      sortValue: (role) => (role.isSystem ? "Système" : "Personnalisé"),
      cell: (role) => (role.isSystem ? "Système" : "Personnalisé"),
    },
    {
      id: "scope",
      header: "Périmètre",
      sortable: true,
      sortValue: (role) => role.scope,
      cell: (role) => (role.scope === "GLOBAL" ? "Global" : "Verticale"),
    },
    {
      id: "permissions",
      header: "Permissions",
      numeric: true,
      sortable: true,
      sortValue: (role) => role.permissionCodes.length,
      cell: (role) => role.permissionCodes.length,
    },
    {
      id: "status",
      header: "Statut",
      sortable: true,
      sortValue: (role) => (role.isActive ? "Actif" : "Inactif"),
      cell: (role) => (
        <div className="flex items-center">
          <Switch
            checked={role.isActive}
            disabled={pending || role.isSystem || !canUpdate}
            aria-label={`${role.isActive ? "Désactiver" : "Activer"} ${role.name}`}
            onCheckedChange={() => toggleRole.mutate(role)}
          />
        </div>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      actions: true,
      hideable: false,
      cell: (role) => {
        const editDisabled = pending || role.isSystem || !canUpdate;
        const deleteDisabled = pending || role.isSystem || !canDelete;
        const editTitle = role.isSystem
          ? "Les rôles système ne peuvent pas être modifiés"
          : !canUpdate
            ? "Vous n’avez pas la permission de modifier des rôles"
            : undefined;
        const deleteTitle = role.isSystem
          ? "Les rôles système ne peuvent pas être supprimés"
          : !canDelete
            ? "Vous n’avez pas la permission de supprimer des rôles"
            : undefined;

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setViewingRoleId(role.id)}
              aria-label={`Voir ${role.name}`}
            >
              <Eye aria-hidden />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => openEditor(role)}
              disabled={editDisabled}
              title={editTitle}
              aria-label={`Modifier ${role.name}`}
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setOperationError(null);
                setPendingDeleteRoles([role]);
              }}
              disabled={deleteDisabled}
              title={deleteTitle}
              aria-label={`Supprimer ${role.name}`}
              className="text-[var(--danger)] hover:text-[var(--danger)]"
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <section className="space-y-[var(--space-4)]" data-testid="edge-role-studio">
      {notice ? <p role="status" className="type-sm text-[var(--success)]">{notice}</p> : null}
      {operationError && !pendingDeleteRoles.length ? (
        <p role="alert" className="type-sm text-[var(--danger)]">{operationError}</p>
      ) : null}

      <DataTable
        columns={roleColumns}
        rows={filteredRoles}
        isRowSelectable={(role) => !role.isSystem}
        selectionResetKey={selectionResetKey}
        rowNumber={false}
        fill={false}
        bulkActions={bulkActions.length ? bulkActions : undefined}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Rechercher par nom, code ou description",
        }}
        toolbar={
          <div className="flex min-w-0 flex-wrap gap-2">
            <div className="min-w-[8rem] flex-1">
              <Select
                className="w-full min-w-0"
                aria-label="Filtrer par périmètre"
                value={scopeFilter}
                onChange={(event) => setScopeFilter(event.target.value as "ALL" | EdgeRoleScope)}
              >
                <option value="ALL">Tous les périmètres</option>
                <option value="GLOBAL">Global</option>
                <option value="VERTICAL">Verticale</option>
              </Select>
            </div>
            <div className="min-w-[8rem] flex-1">
              <Select
                className="w-full min-w-0"
                aria-label="Filtrer par statut"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
              >
                <option value="ALL">Tous les statuts</option>
                <option value="ACTIVE">Actif</option>
                <option value="INACTIVE">Inactif</option>
              </Select>
            </div>
            <div className="min-w-[8rem] flex-1">
              <Select
                className="w-full min-w-0"
                aria-label="Filtrer par type de rôle"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
              >
                <option value="ALL">Tous les types de rôles</option>
                <option value="SYSTEM">Système</option>
                <option value="CUSTOM">Personnalisé</option>
              </Select>
            </div>
          </div>
        }
        directoryTitle="Rôles et permissions"
        directoryDescription={`Affichage de ${filteredRoles.length} sur ${allRoles.length}. Les rôles système sont protégés.`}
        summary={
          <div className="col-span-full grid min-w-0 grid-cols-1 gap-[var(--space-3)] sm:grid-cols-3">
            <KpiCard label="Total des rôles" value={allRoles.length} compact />
            <KpiCard label="Rôles actifs" value={activeRoleCount} compact />
            <KpiCard label="Rôles personnalisés" value={customRoleCount} compact />
          </div>
        }
        addAction={
          canCreate
            ? { label: "Créer le rôle", onClick: () => openEditor(null), disabled: pending }
            : undefined
        }
        onRefresh={() => void rolesQuery.refetch()}
        refreshing={rolesQuery.isFetching}
        empty={
          <EdgeEmptyState
            title={allRoles.length ? "Aucun rôle correspondant" : "Aucun rôle"}
            description={
              allRoles.length
                ? "Modifiez votre recherche ou vos filtres pour voir des rôles."
                : "Aucun rôle Edge n’est disponible pour l’instant."
            }
          />
        }
      />

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) closeEditor();
        }}
        title={creating ? "Créer un rôle personnalisé" : `Modifier ${editorRole?.name ?? "role"}`}
        description={
          creating
            ? "Définissez les détails du rôle et choisissez les permissions qu’il peut accorder."
            : "Modifiez les détails du rôle et ses permissions attribuables."
        }
        size="lg"
        dirty={editorDirty}
        footer={
          <>
            <Button type="button" variant="outline" onClick={closeEditor} disabled={pending}>
              Annuler
            </Button>
            <Button
              type="button"
              disabled={!canSubmit || pending || (creating ? !canCreate : !canUpdate)}
              onClick={() => (creating ? createRole.mutate() : updateRole.mutate())}
            >
              {pending ? "Enregistrement…" : creating ? "Créer le rôle" : "Enregistrer les modifications"}
            </Button>
          </>
        }
      >
        <div className="space-y-[var(--space-4)]">
          {error ? (
            <p role="alert" className="rounded-[var(--radius-sm)] bg-[var(--danger-soft)] p-3 type-sm text-[var(--danger)]">
              {error}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            {creating ? (
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">Code du rôle</span>
                <input
                  className={fieldControlClass}
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase().replace(/\s+/g, "_"))}
                  maxLength={64}
                  placeholder="SUPPORT_ANALYST"
                />
              </label>
            ) : (
              <div className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">Code du rôle</span>
                <p className="rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-2 font-mono type-sm">
                  {editorRole?.code}
                </p>
              </div>
            )}
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">Nom</span>
              <input
                className={fieldControlClass}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs text-[var(--text-muted)]">Description</span>
              <textarea
                className={fieldControlClass}
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">Périmètre</span>
              <select
                className={fieldControlClass}
                value={scope}
                onChange={(event) => {
                  setScope(event.target.value as EdgeRoleScope);
                  setPermissionCodes([]);
                }}
                disabled={!creating}
              >
                <option value="GLOBAL">Global</option>
                <option value="VERTICAL">Verticale</option>
              </select>
            </label>
            {!creating ? (
              <label className="flex items-center gap-2 self-end pb-2 type-sm">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                />
                Rôle actif
              </label>
            ) : null}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="type-sm font-semibold">Permissions</h3>
                <p className="type-xs text-[var(--text-muted)]">
                  {permissionCodes.length} sélectionnées · seules les permissions que vous détenez sont attribuables
                </p>
              </div>
              <input
                className={`${fieldControlClass} max-w-xs`}
                aria-label="Rechercher des permissions"
                placeholder="Rechercher des permissions"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="max-h-[min(40dvh,22rem)] space-y-4 overflow-auto rounded-[var(--radius-sm)] border border-[var(--border)] p-3">
              {Object.entries(groupedPermissions).map(([module, items]) => {
                const assignableCodes =
                  assignablePermissionsByModule[module]?.map((permission) => permission.code) ?? [];
                const selectedCount = assignableCodes.filter((permissionCode) =>
                  permissionCodes.includes(permissionCode),
                ).length;
                const allSelected =
                  assignableCodes.length > 0 && selectedCount === assignableCodes.length;

                return (
                  <fieldset
                    key={module}
                    className="min-w-0 space-y-2 rounded-[var(--radius-sm)] border border-[var(--border)] p-3"
                  >
                    <legend className="w-full px-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="type-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                          {module}
                        </span>
                        <Checkbox
                          compact
                          aria-label={`Tout sélectionner les permissions ${module}`}
                          checked={allSelected}
                          indeterminate={selectedCount > 0 && !allSelected}
                          disabled={!assignableCodes.length || (!creating && !canUpdate)}
                          onChange={(event) =>
                            setPermissionCodes((current) =>
                              event.target.checked
                                ? [...new Set([...current, ...assignableCodes])]
                                : current.filter((code) => !assignableCodes.includes(code)),
                            )
                          }
                        >
                          Tout sélectionner
                        </Checkbox>
                      </span>
                    </legend>
                    <p className="type-xs text-[var(--text-muted)]">
                      {assignableCodes.length
                        ? `${selectedCount} sur ${assignableCodes.length} permissions attribuables sélectionnées`
                        : "Aucune permission de ce groupe que vous pouvez attribuer."}
                    </p>
                    <div className="grid gap-1.5 md:grid-cols-2">
                      {items.map((permission) => {
                        const checked = permissionCodes.includes(permission.code);
                        return (
                          <label
                            key={permission.id}
                            className="flex min-w-0 items-start gap-2 rounded-[var(--radius-sm)] border border-transparent p-2 type-xs hover:border-[var(--border)] hover:bg-[var(--surface-muted)]"
                          >
                            <input
                              type="checkbox"
                              className="atlas-checkbox mt-0.5"
                              checked={checked}
                              disabled={
                                (!creating && !canUpdate) ||
                                (!actorPermissions.includes(permission.code) && !checked)
                              }
                              onChange={(event) =>
                                setPermissionCodes((current) =>
                                  event.target.checked
                                    ? [...current, permission.code]
                                    : current.filter((value) => value !== permission.code),
                                )
                              }
                            />
                            <span className="min-w-0">
                              {permission.description ? (
                                <span className="block text-[var(--text-primary)]">
                                  {permission.description}
                                </span>
                              ) : null}
                              <span
                                className={`block break-words font-mono ${
                                  permission.description
                                    ? "mt-0.5 text-[var(--text-muted)]"
                                    : "text-[var(--text-primary)]"
                                }`}
                              >
                                {permission.code}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
              {!availablePermissions.length ? (
                <p className="type-sm text-[var(--text-muted)]">
                  Aucune permission attribuable ne correspond à ce périmètre et à cette recherche.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(viewingRole)}
        onOpenChange={(open) => {
          if (!open) setViewingRoleId(null);
        }}
        title={viewingRole?.name ?? "Détails du rôle"}
        description="Définition, périmètre et permissions attribuées du rôle."
        size="md"
        bodyClassName="px-[var(--space-4)] py-[var(--space-4)] sm:px-[var(--space-5)]"
      >
        {viewingRole ? (
          <div className="space-y-4">
            <dl className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <dt className="type-xs text-[var(--text-muted)]">Code du rôle</dt>
                <dd className="mt-1 break-words font-mono type-sm">{viewingRole.code}</dd>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <dt className="type-xs text-[var(--text-muted)]">Périmètre</dt>
                <dd className="mt-1 type-sm">{viewingRole.scope === "GLOBAL" ? "Global" : "Verticale"}</dd>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <dt className="type-xs text-[var(--text-muted)]">Type de rôle</dt>
                <dd className="mt-1 type-sm">{viewingRole.isSystem ? "Système" : "Personnalisé"}</dd>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                <dt className="type-xs text-[var(--text-muted)]">Statut</dt>
                <dd className="mt-1">
                  <StatusBadge
                    tone={viewingRole.isActive ? "success" : "neutral"}
                    label={viewingRole.isActive ? "Actif" : "Inactif"}
                  />
                </dd>
              </div>
            </dl>
            {viewingRole.description ? (
              <p className="rounded-[var(--radius-sm)] border-l-2 border-[var(--primary)] bg-[var(--surface-muted)] px-3 py-2 type-sm text-[var(--text-secondary)]">
                {viewingRole.description}
              </p>
            ) : null}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="type-sm font-semibold">Permissions attribuées</h3>
                <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 type-xs font-semibold text-[var(--primary)]">
                  {viewingRole.permissionCodes.length}
                </span>
              </div>
              {assignedPermissionGroups.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {assignedPermissionGroups.map(([module, permissionCodes]) => (
                    <section
                      key={module}
                      className="min-w-0 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border)]"
                    >
                      <header className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                        <h4 className="min-w-0 truncate type-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                          {module}
                        </h4>
                        <span className="shrink-0 type-xs text-[var(--text-muted)]">
                          {permissionCodes.length}
                        </span>
                      </header>
                      <ul className="divide-y divide-[var(--border)]">
                        {permissionCodes.map((permissionCode) => {
                          const permissionDescription =
                            rolePermissionsByCode.get(permissionCode)?.description;
                          return (
                            <li key={permissionCode} className="px-3 py-2">
                              {permissionDescription ? (
                                <span className="block type-xs text-[var(--text-primary)]">
                                  {permissionDescription}
                                </span>
                              ) : null}
                              <code
                                className={`block break-all font-mono type-xs ${
                                  permissionDescription
                                    ? "mt-1 text-[var(--text-muted)]"
                                    : "text-[var(--text-primary)]"
                                }`}
                              >
                                {permissionCode}
                              </code>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              ) : (
                <p className="rounded-[var(--radius-sm)] border border-dashed border-[var(--border)] p-3 type-sm text-[var(--text-muted)]">
                  Aucune permission attribuée.
                </p>
              )}
            </section>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={pendingDeleteRoles.length > 0}
        onOpenChange={(open) => {
          if (!open && !deleteRole.isPending) {
            setPendingDeleteRoles([]);
            setOperationError(null);
          }
        }}
        title={
          pendingDeleteRoles.length > 1
            ? "Supprimer les rôles personnalisés sélectionnés ?"
            : "Supprimer le rôle personnalisé ?"
        }
        description="Cette action est irréversible."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPendingDeleteRoles([]);
                setOperationError(null);
              }}
              disabled={deleteRole.isPending}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => deleteRole.mutate()}
              disabled={deleteRole.isPending}
            >
              {deleteRole.isPending
                ? "Suppression…"
                : pendingDeleteRoles.length > 1
                  ? `Supprimer ${pendingDeleteRoles.length} roles`
                  : "Supprimer le rôle"}
            </Button>
          </>
        }
      >
        {pendingDeleteRoles.length ? (
          <div className="space-y-3">
            {pendingDeleteRoles.length === 1 ? (
              <p className="type-sm">
                Supprimer <strong>{pendingDeleteRoles[0].name}</strong> ({pendingDeleteRoles[0].code})?
              </p>
            ) : (
              <div>
                <p className="type-sm">
                  Supprimer ces {pendingDeleteRoles.length} rôles personnalisés ?
                </p>
                <ul className="mt-2 max-h-[min(30dvh,14rem)] space-y-1 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] p-2 type-sm">
                  {pendingDeleteRoles.map((role) => (
                    <li key={role.id}>{role.name}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="rounded-[var(--radius-sm)] bg-[var(--danger-soft)] p-3 type-sm text-[var(--danger)]">
              Toutes les attributions de ces rôles seront aussi retirées. Les administrateurs qui les ont perdront immédiatement leurs permissions.
            </p>
            {operationError ? (
              <p role="alert" className="type-sm text-[var(--danger)]">{operationError}</p>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </section>
  );
}
