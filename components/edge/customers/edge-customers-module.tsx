"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus, RefreshCw, Save, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  ACCOUNT_TYPE_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  accountDisplayName,
  accountStatusLabel,
  accountStatusTone,
  accountTypeLabel,
  accountsFiltersFromSavedView,
  accountsToCsv,
  downloadTextFile,
  formatAccountCreatedResult,
  summarizeBulkAssign,
  unwrapAccountList,
  unwrapAdministrators,
  unwrapExportJob,
  unwrapSavedViews,
  type BulkAssignResult,
} from "@/lib/edge/customers";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { useToast } from "@/components/feedback/toast";
import type { CommercialAccount } from "@/types/edge-customers";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

const emptyForm = {
  legalName: "",
  tradeName: "",
  accountType: "BUSINESS_ORGANIZATION",
  country: "",
  region: "",
  city: "",
  addressLine1: "",
  industry: "",
  companySize: "",
  website: "",
  emailDomain: "",
  phoneNormalized: "",
  legalIdentifier: "",
  legalIdentifierType: "",
  forceCreateDespiteDuplicates: false,
};

export function EdgeCustomersModule({
  embedded = false,
}: {
  /** When true, omit full page chrome (used inside Sales studio accounts tab). */
  embedded?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const {
    permissions,
    activeVerticalId,
    activeWorkspace,
    chromeMode,
    isLoading: platformLoading,
  } = useEdgePlatform();

  const canRead = hasEdgePermission(permissions, "platform:sales:accounts:read");
  const canCreate = hasEdgePermission(
    permissions,
    "platform:sales:accounts:create",
  );
  const canUpdate = hasEdgePermission(
    permissions,
    "platform:sales:accounts:update",
  );
  const canExport =
    hasEdgePermission(permissions, "platform:sales:analytics:read") ||
    canRead;

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState("");
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [saveViewOpen, setSaveViewOpen] = useState(false);
  const [saveViewName, setSaveViewName] = useState("");
  const [bulkOwnerId, setBulkOwnerId] = useState("");
  const [bulkResults, setBulkResults] = useState<BulkAssignResult[] | null>(
    null,
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [form, setForm] = useState(emptyForm);
  const [dupPreview, setDupPreview] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: [
      "edge",
      "sales",
      "accounts",
      activeVerticalId ?? "all",
      q,
      status,
      unassignedOnly,
      ownerFilter,
      page,
    ],
    enabled: canRead,
    queryFn: () =>
      edgeApi.listSalesAccounts({
        q: q.trim() || undefined,
        status: status || undefined,
        unassignedOnly: unassignedOnly || undefined,
        ownerAdministratorId:
          !unassignedOnly && ownerFilter ? ownerFilter : undefined,
        verticalId: activeVerticalId ?? undefined,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      }),
  });

  const adminsQuery = useQuery({
    queryKey: ["edge", "administrators", "picker"],
    enabled: canRead,
    queryFn: () => edgeApi.listAdministrators("page=1&limit=100"),
    staleTime: 60_000,
  });

  const viewsQuery = useQuery({
    queryKey: ["edge", "sales", "views", "ACCOUNT"],
    enabled: canRead,
    queryFn: () => edgeApi.listSalesSavedViews("ACCOUNT"),
    staleTime: 30_000,
  });

  const overviewQuery = useQuery({
    queryKey: ["edge", "sales", "overview", activeVerticalId ?? "all"],
    enabled: canRead && !embedded,
    queryFn: () =>
      edgeApi.getSalesOverview({ verticalId: activeVerticalId ?? undefined }),
  });

  const { items, total } = useMemo(
    () => unwrapAccountList(listQuery.data),
    [listQuery.data],
  );

  const admins = useMemo(
    () => unwrapAdministrators(adminsQuery.data),
    [adminsQuery.data],
  );
  const adminLabel = useMemo(() => {
    const map = new Map(admins.map((a) => [a.id, a.label]));
    return (id: string | null | undefined) =>
      id ? (map.get(id) ?? `${id.slice(0, 8)}…`) : "Non affecté";
  }, [admins]);

  const savedViews = useMemo(
    () => unwrapSavedViews(viewsQuery.data),
    [viewsQuery.data],
  );

  const overview = useMemo(() => {
    const raw = overviewQuery.data as
      | { data?: { accountsTotal?: number }; accountsTotal?: number }
      | undefined;
    return raw?.data ?? raw ?? null;
  }, [overviewQuery.data]);

  const workspaceLabel =
    activeWorkspace?.vertical?.displayName ??
    activeWorkspace?.vertical?.name ??
    activeWorkspace?.vertical?.code ??
    null;

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await edgeApi.createSalesAccount({
        legalName: form.legalName.trim(),
        tradeName: form.tradeName.trim() || null,
        accountType: form.accountType,
        country: form.country.trim() || null,
        region: form.region.trim() || null,
        city: form.city.trim() || null,
        addressLine1: form.addressLine1.trim() || null,
        industry: form.industry.trim() || null,
        companySize: form.companySize || null,
        website: form.website.trim() || null,
        emailDomain: form.emailDomain.trim() || null,
        phoneNormalized: form.phoneNormalized.trim() || null,
        legalIdentifier: form.legalIdentifier.trim() || null,
        legalIdentifierType: form.legalIdentifierType.trim() || null,
        verticalId: activeVerticalId ?? null,
        forceCreateDespiteDuplicates: form.forceCreateDespiteDuplicates,
      });
      return formatAccountCreatedResult(res);
    },
    onSuccess: (result) => {
      setCreateOpen(false);
      setForm(emptyForm);
      setDupPreview(null);
      void queryClient.invalidateQueries({ queryKey: ["edge", "sales", "accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["edge", "sales", "overview"] });
      toast.push({
        title: "Compte client créé",
        description: result.account
          ? `${accountDisplayName(result.account)} · ${result.account.accountNumber}`
          : "Compte commercial enregistré",
        tone: "success",
      });
      if (result.account?.id) {
        router.push(`/edge/customers/${result.account.id}`);
      }
    },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const raw = await edgeApi.exportSalesEntities({
        entityType: "ACCOUNT",
        format: "CSV",
        verticalId: activeVerticalId ?? undefined,
        filters: {
          verticalId: activeVerticalId ?? undefined,
          status: status || undefined,
          q: q.trim() || undefined,
          unassignedOnly: unassignedOnly || undefined,
          ownerAdministratorId: ownerFilter || undefined,
        },
      });
      return unwrapExportJob(raw);
    },
    onSuccess: (job) => {
      if (job.status === "DENIED") {
        toast.push({
          title: "Export refusé",
          description: job.denialReason ?? "Permission d’export manquante",
          tone: "danger",
        });
        return;
      }
      const csv = accountsToCsv(job.payload);
      downloadTextFile(
        `customers-${activeVerticalId ?? "global"}-${Date.now()}.csv`,
        csv,
      );
      toast.push({
        title: "Export prêt",
        description: `${job.rowCount} compte(s) · limité(s) à l’espace actif`,
        tone: "success",
      });
    },
    onError: (err) => {
      toast.push({
        title: "L’export a échoué",
        description:
          err instanceof EdgeApiError ? err.message : "Impossible d’exporter",
        tone: "danger",
      });
    },
  });

  const saveViewMutation = useMutation({
    mutationFn: () =>
      edgeApi.createSalesSavedView({
        name: saveViewName.trim(),
        scope: "PERSONAL",
        entityType: "ACCOUNT",
        filters: {
          q: q.trim() || undefined,
          status: status || undefined,
          unassignedOnly: unassignedOnly || undefined,
          ownerAdministratorId: ownerFilter || undefined,
          verticalId: activeVerticalId ?? undefined,
        },
      }),
    onSuccess: () => {
      setSaveViewOpen(false);
      setSaveViewName("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "views", "ACCOUNT"],
      });
      toast.push({ title: "Vue enregistrée", tone: "success" });
    },
  });

  const bulkAssignMutation = useMutation({
    mutationFn: async () => {
      const ids = [...selected];
      const results: BulkAssignResult[] = [];
      for (const accountId of ids) {
        try {
          await edgeApi.updateSalesAccount(accountId, {
            ownerAdministratorId: bulkOwnerId || null,
            verticalId: activeVerticalId ?? undefined,
          });
          results.push({ accountId, ok: true });
        } catch (err) {
          results.push({
            accountId,
            ok: false,
            error:
              err instanceof EdgeApiError
                ? err.message
                : err instanceof Error
                  ? err.message
                  : "Échec",
          });
        }
      }
      return results;
    },
    onSuccess: (results) => {
      setBulkResults(results);
      const summary = summarizeBulkAssign(results);
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "accounts"],
      });
      toast.push({
        title: "Affectation en masse terminée",
        description: `${summary.ok} ok · ${summary.failed} failed`,
        tone: summary.failed ? "warning" : "success",
      });
      if (summary.failed === 0) {
        setSelected(new Set());
      }
    },
  });

  const applySavedView = (viewId: string) => {
    const view = savedViews.find((v) => v.id === viewId);
    if (!view) return;
    const next = accountsFiltersFromSavedView(view);
    setQ(next.q);
    setStatus(next.status);
    setUnassignedOnly(next.unassignedOnly);
    setOwnerFilter(next.ownerAdministratorId);
    setPage(0);
    setSelected(new Set());
  };

  const toggleRow = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const createError =
    createMutation.error instanceof EdgeApiError
      ? createMutation.error.message
      : createMutation.error
        ? "Impossible de créer le compte"
        : null;

  const checkDuplicates = async () => {
    if (!form.legalName.trim()) {
      setDupPreview("Saisissez d’abord une raison sociale.");
      return;
    }
    try {
      const raw = await edgeApi.findSalesAccountDuplicates({
        legalName: form.legalName.trim(),
        legalIdentifier: form.legalIdentifier.trim() || null,
        emailDomain: form.emailDomain.trim() || null,
        phoneNormalized: form.phoneNormalized.trim() || null,
        country: form.country.trim() || null,
        verticalId: activeVerticalId ?? null,
      });
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as { data?: unknown[] })?.data)
          ? (raw as { data: unknown[] }).data
          : [];
      if (!list.length) {
        setDupPreview("Aucun compte correspondant dans ce périmètre d’espace.");
        return;
      }
      setDupPreview(
        `${list.length} correspondance(s) possible(s). Vérifiez avant de forcer la création.`,
      );
    } catch (err) {
      setDupPreview(
        err instanceof EdgeApiError ? err.message : "La vérification des doublons a échoué",
      );
    }
  };

  if (platformLoading) {
    return <EdgeLoadingState label="Chargement de l’espace…" />;
  }

  if (!canRead) {
    return (
      <EdgeForbiddenState description="Nécessite platform:sales:accounts:read." />
    );
  }

  const header = (
    <PageHeader
      title="Clients et comptes"
      description={
        chromeMode === "workspace"
          ? `Relations clients SaaS de ${workspaceLabel ?? "cette verticale"} — ni des consommateurs finaux, ni des locataires.`
          : "Comptes commerciaux de tout l’écosystème. Préférez un espace de verticale pour un travail limité au portefeuille."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void listQuery.refetch()}
            disabled={listQuery.isFetching}
          >
            <RefreshCw className={cn("size-3.5", listQuery.isFetching && "animate-spin")} />
            Actualiser
          </Button>
          {canExport ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="customers-export"
              disabled={exportMutation.isPending}
              onClick={() => exportMutation.mutate()}
            >
              <Download className="size-3.5" />
              Exporter
            </Button>
          ) : null}
          {canRead ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSaveViewName("");
                setSaveViewOpen(true);
              }}
            >
              <Save className="size-3.5" />
              Enregistrer la vue
            </Button>
          ) : null}
          {canUpdate && selected.size > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="customers-bulk-assign"
              onClick={() => {
                setBulkResults(null);
                setBulkOwnerId("");
                setBulkOpen(true);
              }}
            >
              <UserPlus className="size-3.5" />
              Affecter ({selected.size})
            </Button>
          ) : null}
          {canCreate ? (
            <Button
              type="button"
              size="sm"
              data-testid="customers-create-open"
              onClick={() => {
                createMutation.reset();
                setDupPreview(null);
                setForm(emptyForm);
                setCreateOpen(true);
              }}
            >
              <Plus className="size-3.5" />
              Ajouter un client
            </Button>
          ) : null}
        </div>
      }
    />
  );

  return (
    <div className="space-y-[var(--space-5)]" data-testid="edge-customers-module">
      {!embedded ? (
        <>
          <EdgeContextModeBanner domainLabel="Clients et comptes" />
          {header}
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="type-md font-semibold text-[var(--text-primary)]">
              Clients et comptes
            </h2>
            <p className="type-xs text-[var(--text-muted)]">
              Comptes commerciaux (P4) — ouvrez le module dédié pour la vue Compte 360.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/edge/customers">Ouvrir le module complet</Link>
            </Button>
            {canCreate ? (
              <Button
                size="sm"
                data-testid="customers-create-open"
                onClick={() => {
                  createMutation.reset();
                  setForm(emptyForm);
                  setCreateOpen(true);
                }}
              >
                <Plus className="size-3.5" />
                Ajouter un client
              </Button>
            ) : null}
          </div>
        </div>
      )}

      {!embedded && overview?.accountsTotal != null ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Comptes dans le périmètre
            </p>
            <p className="type-lg font-semibold text-[var(--text-primary)]">
              {overview.accountsTotal}
            </p>
            <p className="type-xs text-[var(--text-secondary)]">
              Issu de la vue d’ensemble des ventes · limité à la verticale lorsqu’un espace est actif
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Page de l’annuaire
            </p>
            <p className="type-lg font-semibold text-[var(--text-primary)]">
              {items.length}
              <span className="type-sm font-normal text-[var(--text-muted)]">
                {" "}
                / {total}
              </span>
            </p>
            <p className="type-xs text-[var(--text-secondary)]">
              Recherche et pagination côté serveur
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3">
            <p className="type-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Périmètre
            </p>
            <p className="type-md font-semibold text-[var(--text-primary)]">
              {chromeMode === "workspace"
                ? (workspaceLabel ?? "Espace de travail")
                : "Console globale"}
            </p>
            <p className="type-xs text-[var(--text-secondary)]">
              Client ≠ locataire ≠ organisation BB
            </p>
          </div>
        </div>
      ) : null}

      <FilterBar
        search={q}
        onSearchChange={(v) => {
          setQ(v);
          setPage(0);
        }}
        searchPlaceholder="Rechercher par nom, numéro, domaine…"
        chips={[
          ...(status
            ? [
                {
                  id: "status",
                  label: `Statut : ${accountStatusLabel(status)}`,
                  onRemove: () => {
                    setStatus("");
                    setPage(0);
                  },
                },
              ]
            : []),
          ...(unassignedOnly
            ? [
                {
                  id: "unassigned",
                  label: "Sans responsable",
                  onRemove: () => {
                    setUnassignedOnly(false);
                    setPage(0);
                  },
                },
              ]
            : []),
          ...(ownerFilter
            ? [
                {
                  id: "owner",
                  label: `Responsable : ${adminLabel(ownerFilter)}`,
                  onRemove: () => {
                    setOwnerFilter("");
                    setPage(0);
                  },
                },
              ]
            : []),
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 type-sm text-[var(--text-secondary)]">
              <span className="sr-only">Vues enregistrées</span>
              <Select
                className={fieldControlClass + " h-8 w-auto max-w-[10rem]"}
                value=""
                aria-label="Appliquer la vue enregistrée"
                onChange={(e) => {
                  if (e.target.value) applySavedView(e.target.value);
                }}
              >
                <option value="">Vues enregistrées…</option>
                {savedViews.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className="flex items-center gap-2 type-sm text-[var(--text-secondary)]">
              <span className="sr-only">Filtre de statut</span>
              <Select
                className={fieldControlClass + " h-8 w-auto"}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(0);
                }}
                aria-label="Filtrer par statut du compte"
              >
                <option value="">Tous les statuts</option>
                {["PROSPECT", "QUALIFIED", "ACTIVE_CUSTOMER", "INACTIVE", "ARCHIVED"].map(
                  (s) => (
                    <option key={s} value={s}>
                      {accountStatusLabel(s)}
                    </option>
                  ),
                )}
              </Select>
            </label>
            <label className="flex items-center gap-2 type-sm text-[var(--text-secondary)]">
              <span className="sr-only">Filtre de responsable</span>
              <Select
                className={fieldControlClass + " h-8 w-auto max-w-[12rem]"}
                value={ownerFilter}
                disabled={unassignedOnly}
                onChange={(e) => {
                  setOwnerFilter(e.target.value);
                  setUnassignedOnly(false);
                  setPage(0);
                }}
                aria-label="Filtrer par responsable du compte"
              >
                <option value="">Tous les responsables</option>
                {admins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </label>
            <Button
              type="button"
              size="sm"
              variant={unassignedOnly ? "secondary" : "outline"}
              aria-pressed={unassignedOnly}
              onClick={() => {
                setUnassignedOnly((v) => !v);
                setOwnerFilter("");
                setPage(0);
              }}
            >
              Non affecté
            </Button>
          </div>
        }
      />

      {listQuery.isLoading ? (
        <EdgeLoadingState label="Chargement des clients…" />
      ) : listQuery.isError ? (
        <EdgeErrorState
          error={listQuery.error}
          onRetry={() => void listQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EdgeEmptyState
          title="Aucun compte client"
          description={
            q || status || unassignedOnly || ownerFilter
              ? "Aucun compte ne correspond aux filtres actuels dans ce périmètre d’espace."
              : "Enregistrez la première relation client SaaS de cette verticale."
          }
        />
      ) : (
        <>
          <DataTable<CommercialAccount>
            density="compact"
            stickyHeader
            rowKey={(row) => row.id}
            rows={items}
            selectedKeys={canUpdate ? selected : undefined}
            onToggleRow={canUpdate ? toggleRow : undefined}
            emptyTitle="Aucun compte client"
            columns={[
              {
                id: "name",
                header: "Client",
                cell: (row) => (
                  <div className="min-w-0">
                    <Link
                      href={`/edge/customers/${row.id}`}
                      className="font-medium text-[var(--primary)] hover:underline"
                    >
                      {accountDisplayName(row)}
                    </Link>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.accountNumber}
                      {row.legalIdentifier ? ` · ${row.legalIdentifier}` : ""}
                    </p>
                  </div>
                ),
              },
              {
                id: "type",
                header: "Type",
                cell: (row) => (
                  <span className="type-sm text-[var(--text-secondary)]">
                    {accountTypeLabel(row.accountType)}
                  </span>
                ),
              },
              {
                id: "status",
                header: "Cycle de vie",
                cell: (row) => (
                  <StatusBadge
                    tone={accountStatusTone(row.status)}
                    label={accountStatusLabel(row.status)}
                  />
                ),
              },
              {
                id: "geo",
                header: "Localisation",
                cell: (row) => (
                  <span className="type-sm text-[var(--text-secondary)]">
                    {[row.city, row.country].filter(Boolean).join(", ") || "—"}
                  </span>
                ),
              },
              {
                id: "industry",
                header: "Secteur",
                cell: (row) => (
                  <span className="type-sm text-[var(--text-secondary)]">
                    {row.industry ?? "—"}
                  </span>
                ),
              },
              {
                id: "owner",
                header: "Responsable",
                cell: (row) => (
                  <span className="type-sm text-[var(--text-secondary)]">
                    {adminLabel(row.ownerAdministratorId)}
                  </span>
                ),
              },
              {
                id: "updated",
                header: "Mis à jour",
                cell: (row) => (
                  <span className="type-xs text-[var(--text-muted)]">
                    {row.updatedAt
                      ? new Date(row.updatedAt).toLocaleString()
                      : "—"}
                  </span>
                ),
              },
            ]}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="type-xs text-[var(--text-muted)]">
              Affichage de {page * PAGE_SIZE + 1}–
              {Math.min((page + 1) * PAGE_SIZE, total)} sur {total}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Précédent
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={(page + 1) * PAGE_SIZE >= total}
                onClick={() => setPage((p) => p + 1)}
              >
                Suivant
              </Button>
            </div>
          </div>
        </>
      )}

      <EdgePermissionGate permission="platform:sales:accounts:create">
        <EdgeFormModal
          open={createOpen}
          onOpenChange={setCreateOpen}
          title="Enregistrer un compte client"
          description="Crée un compte client. Aucun locataire ni abonnement n’est créé."
          size="lg"
          dirty={Boolean(form.legalName || form.tradeName)}
          submitting={createMutation.isPending}
          submitLabel="Créer le compte"
          error={createError}
          testId="customers-create-form"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          footerExtra={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void checkDuplicates()}
            >
              Vérifier les doublons
            </Button>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Raison sociale *
              </span>
              <input
                required
                className={fieldControlClass}
                value={form.legalName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, legalName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Nom commercial
              </span>
              <input
                className={fieldControlClass}
                value={form.tradeName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tradeName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Type de compte
              </span>
              <Select
                value={form.accountType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, accountType: e.target.value }))
                }
              >
                {ACCOUNT_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {accountTypeLabel(t)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Pays
              </span>
              <input
                className={fieldControlClass}
                value={form.country}
                onChange={(e) =>
                  setForm((f) => ({ ...f, country: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Région
              </span>
              <input
                className={fieldControlClass}
                value={form.region}
                onChange={(e) =>
                  setForm((f) => ({ ...f, region: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Ville
              </span>
              <input
                className={fieldControlClass}
                value={form.city}
                onChange={(e) =>
                  setForm((f) => ({ ...f, city: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Adresse
              </span>
              <input
                className={fieldControlClass}
                value={form.addressLine1}
                onChange={(e) =>
                  setForm((f) => ({ ...f, addressLine1: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Secteur / catégorie
              </span>
              <input
                className={fieldControlClass}
                value={form.industry}
                onChange={(e) =>
                  setForm((f) => ({ ...f, industry: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Taille de l’entreprise
              </span>
              <Select
                value={form.companySize}
                onChange={(e) =>
                  setForm((f) => ({ ...f, companySize: e.target.value }))
                }
              >
                <option value="">—</option>
                {COMPANY_SIZE_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Identifiant légal
              </span>
              <input
                className={fieldControlClass}
                value={form.legalIdentifier}
                onChange={(e) =>
                  setForm((f) => ({ ...f, legalIdentifier: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Type d’identifiant
              </span>
              <input
                className={fieldControlClass}
                placeholder="SIRET, VAT, EIN…"
                value={form.legalIdentifierType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    legalIdentifierType: e.target.value,
                  }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Domaine e-mail
              </span>
              <input
                className={fieldControlClass}
                placeholder="company.com"
                value={form.emailDomain}
                onChange={(e) =>
                  setForm((f) => ({ ...f, emailDomain: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Téléphone (normalisé)
              </span>
              <input
                className={fieldControlClass}
                value={form.phoneNormalized}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phoneNormalized: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium text-[var(--text-secondary)]">
                Site web
              </span>
              <input
                className={fieldControlClass}
                value={form.website}
                onChange={(e) =>
                  setForm((f) => ({ ...f, website: e.target.value }))
                }
              />
            </label>
            {dupPreview ? (
              <p
                className="sm:col-span-2 type-sm text-[var(--warning)]"
                role="status"
              >
                {dupPreview}
              </p>
            ) : null}
            <label className="flex items-center gap-2 sm:col-span-2 type-sm">
              <input
                type="checkbox"
                checked={form.forceCreateDespiteDuplicates}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    forceCreateDespiteDuplicates: e.target.checked,
                  }))
                }
              />
              Forcer la création malgré les doublons possibles (dérogation tracée)
            </label>
            {chromeMode === "workspace" && !activeVerticalId ? (
              <p className="sm:col-span-2 type-sm text-[var(--danger)]">
                La verticale de l’espace n’est pas confirmée — la création n’est pas sûre tant que le contexte n’est pas synchronisé.
              </p>
            ) : null}
          </div>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={saveViewOpen}
        onOpenChange={setSaveViewOpen}
        title="Enregistrer la vue de l’annuaire"
        description="Enregistre les filtres actuels comme l’une de vos vues."
        submitting={saveViewMutation.isPending}
        submitLabel="Enregistrer la vue"
        error={
          saveViewMutation.error instanceof EdgeApiError
            ? saveViewMutation.error.message
            : saveViewMutation.error
              ? "Impossible d’enregistrer la vue"
              : null
        }
        onSubmit={(e) => {
          e.preventDefault();
          if (!saveViewName.trim()) return;
          saveViewMutation.mutate();
        }}
      >
        <label className="space-y-1">
          <span className="type-xs font-medium">Nom de la vue *</span>
          <input
            required
            className={fieldControlClass}
            value={saveViewName}
            onChange={(e) => setSaveViewName(e.target.value)}
            aria-label="Nom de la vue enregistrée"
          />
        </label>
      </EdgeFormModal>

      <EdgePermissionGate permission="platform:sales:accounts:update">
        <EdgeFormModal
          open={bulkOpen}
          onOpenChange={setBulkOpen}
          title="Affecter des responsables en masse"
          description={`${selected.size} compte(s) sélectionné(s). Chaque mise à jour est autorisée séparément ; les échecs partiels sont signalés.`}
          submitting={bulkAssignMutation.isPending}
          submitLabel="Affecter la sélection"
          error={
            bulkAssignMutation.error instanceof EdgeApiError
              ? bulkAssignMutation.error.message
              : null
          }
          testId="customers-bulk-assign-form"
          onSubmit={(e) => {
            e.preventDefault();
            bulkAssignMutation.mutate();
          }}
        >
          <div className="space-y-3">
            <label className="space-y-1 block">
              <span className="type-xs font-medium">Administrateur responsable</span>
              <Select
                value={bulkOwnerId}
                onChange={(e) => setBulkOwnerId(e.target.value)}
                aria-label="Affecter un responsable en masse"
              >
                <option value="">Retirer l’affectation</option>
                {admins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </label>
            {bulkResults ? (
              <div
                className="max-h-48 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] p-2"
                role="status"
                aria-live="polite"
              >
                <p className="type-xs text-[var(--text-muted)] mb-2">
                  {summarizeBulkAssign(bulkResults).ok} ok ·{" "}
                  {summarizeBulkAssign(bulkResults).failed} échec
                </p>
                <ul className="space-y-1">
                  {bulkResults.map((r) => (
                    <li key={r.accountId} className="type-xs">
                      <span
                        className={
                          r.ok
                            ? "text-[var(--success)]"
                            : "text-[var(--danger)]"
                        }
                      >
                        {r.ok ? "OK" : "FAIL"}
                      </span>{" "}
                      {r.accountId.slice(0, 8)}…
                      {r.error ? ` — ${r.error}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </EdgeFormModal>
      </EdgePermissionGate>
    </div>
  );
}
