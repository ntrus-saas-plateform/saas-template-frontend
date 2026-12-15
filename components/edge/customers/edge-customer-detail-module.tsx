"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { KeyValueList } from "@/components/ui/key-value";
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
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  CONTACT_STAKEHOLDER_TYPES,
  accountDisplayName,
  accountStatusLabel,
  accountStatusTone,
  accountTypeLabel,
  nextAccountStatuses,
  unwrapAccount,
  unwrapAdministrators,
  unwrapList,
} from "@/lib/edge/customers";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { useToast } from "@/components/feedback/toast";
import type {
  AccountTimelineEvent,
  CommercialAccount,
  SalesContact,
} from "@/types/edge-customers";
import { cn } from "@/lib/utils";

type Panel =
  | "overview"
  | "contacts"
  | "commercial"
  | "subscriptions"
  | "billing"
  | "tenants"
  | "activity";

const PANELS: { id: Panel; label: string }[] = [
  { id: "overview", label: "Vue d’ensemble" },
  { id: "contacts", label: "Contacts" },
  { id: "commercial", label: "Commercial" },
  { id: "subscriptions", label: "Abonnements" },
  { id: "billing", label: "Facturation" },
  { id: "tenants", label: "Locataires" },
  { id: "activity", label: "Activité" },
];

function PanelShell({
  title,
  description,
  children,
  unavailable,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  unavailable?: string | null;
}) {
  return (
    <section className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div>
        <h3 className="type-sm font-semibold text-[var(--text-primary)]">
          {title}
        </h3>
        {description ? (
          <p className="type-xs text-[var(--text-muted)]">{description}</p>
        ) : null}
      </div>
      {unavailable ? (
        <p className="type-sm text-[var(--warning)]" role="status">
          {unavailable}
        </p>
      ) : (
        children
      )}
    </section>
  );
}

export function EdgeCustomerDetailModule({ accountId }: { accountId: string }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { permissions, activeVerticalId, isLoading: platformLoading } =
    useEdgePlatform();
  const [panel, setPanel] = useState<Panel>("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    legalName: "",
    tradeName: "",
    status: "",
    industry: "",
    country: "",
    website: "",
    ownerAdministratorId: "",
  });
  const [contactForm, setContactForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    jobTitle: "",
    stakeholderType: "PRIMARY_CONTACT",
    setAsPrimary: true,
  });

  const canRead = hasEdgePermission(permissions, "platform:sales:accounts:read");
  const canUpdate = hasEdgePermission(
    permissions,
    "platform:sales:accounts:update",
  );
  const canContacts = hasEdgePermission(
    permissions,
    "platform:sales:contacts:read",
  );
  const canManageContacts = hasEdgePermission(
    permissions,
    "platform:sales:contacts:manage",
  );

  const accountQuery = useQuery({
    queryKey: ["edge", "sales", "accounts", accountId, activeVerticalId ?? "all"],
    enabled: canRead && Boolean(accountId),
    queryFn: () => edgeApi.getSalesAccount(accountId),
  });

  const account = useMemo(
    () => unwrapAccount(accountQuery.data),
    [accountQuery.data],
  );

  const adminsQuery = useQuery({
    queryKey: ["edge", "administrators", "picker"],
    enabled: canUpdate || canRead,
    queryFn: () => edgeApi.listAdministrators("page=1&limit=100"),
    staleTime: 60_000,
  });

  const admins = useMemo(
    () => unwrapAdministrators(adminsQuery.data),
    [adminsQuery.data],
  );

  const contactsQuery = useQuery({
    queryKey: ["edge", "sales", "contacts", accountId, activeVerticalId ?? "all"],
    enabled: canContacts && panel === "contacts",
    queryFn: () =>
      edgeApi.listSalesContacts({
        accountId,
        verticalId: activeVerticalId ?? undefined,
      }),
  });

  const timelineQuery = useQuery({
    queryKey: ["edge", "sales", "accounts", accountId, "timeline"],
    enabled: canRead && panel === "activity",
    queryFn: () => edgeApi.getSalesAccountTimeline(accountId, { limit: 50 }),
  });

  const opportunitiesQuery = useQuery({
    queryKey: ["edge", "sales", "opportunities", "by-account", accountId],
    enabled:
      panel === "commercial" &&
      hasEdgePermission(permissions, "platform:sales:opportunities:read"),
    queryFn: () =>
      edgeApi.listSalesOpportunities({
        accountId,
        verticalId: activeVerticalId ?? undefined,
        limit: 25,
      }),
  });

  const subscriptionsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "by-account", accountId],
    enabled:
      panel === "subscriptions" &&
      hasEdgePermission(permissions, "platform:subscriptions:read"),
    queryFn: () =>
      edgeApi.listSubscriptions({
        accountId,
        verticalId: activeVerticalId ?? undefined,
        limit: 25,
      }),
  });

  const billingQuery = useQuery({
    queryKey: ["edge", "billing", "accounts", "by-commercial", accountId],
    enabled:
      panel === "billing" &&
      hasEdgePermission(permissions, "platform:billing:accounts:read"),
    queryFn: () =>
      edgeApi.listBillingAccounts({
        verticalId: activeVerticalId ?? undefined,
      }),
  });

  const tenantsQuery = useQuery({
    queryKey: ["edge", "tm", "tenants", "by-account", accountId],
    enabled:
      panel === "tenants" &&
      hasEdgePermission(permissions, "platform:tenant_management:search"),
    queryFn: () =>
      edgeApi.listTenants({
        accountId,
        verticalId: activeVerticalId ?? undefined,
        limit: 50,
      }),
  });

  const contacts = useMemo(
    () => unwrapList<SalesContact>(contactsQuery.data),
    [contactsQuery.data],
  );
  const timeline = useMemo(
    () => unwrapList<AccountTimelineEvent>(timelineQuery.data),
    [timelineQuery.data],
  );
  const opportunities = useMemo(
    () => unwrapList<{ id: string; name?: string; status?: string }>(opportunitiesQuery.data),
    [opportunitiesQuery.data],
  );
  const subscriptions = useMemo(
    () =>
      unwrapList<{ id: string; status?: string; planCode?: string }>(
        subscriptionsQuery.data,
      ),
    [subscriptionsQuery.data],
  );
  const billingAccounts = useMemo(() => {
    const all = unwrapList<{
      id: string;
      commercialAccountId?: string;
      status?: string;
    }>(billingQuery.data);
    return all.filter((b) => b.commercialAccountId === accountId);
  }, [billingQuery.data, accountId]);
  const tenants = useMemo(
    () =>
      unwrapList<{
        id: string;
        name?: string;
        status?: string;
        accountId?: string | null;
      }>(tenantsQuery.data),
    [tenantsQuery.data],
  );

  const updateMutation = useMutation({
    mutationFn: () =>
      edgeApi.updateSalesAccount(accountId, {
        legalName: editForm.legalName.trim() || undefined,
        tradeName: editForm.tradeName.trim() || null,
        status: editForm.status || undefined,
        industry: editForm.industry.trim() || null,
        country: editForm.country.trim() || null,
        website: editForm.website.trim() || null,
        ownerAdministratorId: editForm.ownerAdministratorId.trim() || null,
        verticalId: activeVerticalId ?? undefined,
      }),
    onSuccess: () => {
      setEditOpen(false);
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "accounts", accountId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "accounts"],
      });
      toast.push({
        title: "Compte mis à jour",
        tone: "success",
      });
    },
  });

  const createContactMutation = useMutation({
    mutationFn: async () => {
      const created = await edgeApi.createSalesContact({
        accountId,
        firstName: contactForm.firstName.trim(),
        lastName: contactForm.lastName.trim(),
        email: contactForm.email.trim() || null,
        jobTitle: contactForm.jobTitle.trim() || null,
        stakeholderType: contactForm.stakeholderType,
      });
      const contactId = (() => {
        if (!created || typeof created !== "object") return null;
        const r = created as { id?: string; data?: { id?: string } };
        if (typeof r.id === "string") return r.id;
        if (r.data && typeof r.data.id === "string") return r.data.id;
        return unwrapList<{ id: string }>(created)[0]?.id ?? null;
      })();
      if (contactForm.setAsPrimary && contactId) {
        await edgeApi.addSalesContactRole(contactId, {
          accountId,
          roleType: contactForm.stakeholderType || "PRIMARY_CONTACT",
          isPrimary: true,
        });
      }
      return created;
    },
    onSuccess: () => {
      setContactOpen(false);
      setContactForm({
        firstName: "",
        lastName: "",
        email: "",
        jobTitle: "",
        stakeholderType: "PRIMARY_CONTACT",
        setAsPrimary: true,
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "contacts", accountId],
      });
      toast.push({ title: "Contact créé", tone: "success" });
    },
  });

  const setPrimaryMutation = useMutation({
    mutationFn: (contactId: string) =>
      edgeApi.addSalesContactRole(contactId, {
        accountId,
        roleType: "PRIMARY_CONTACT",
        isPrimary: true,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "contacts", accountId],
      });
      toast.push({ title: "Contact principal mis à jour", tone: "success" });
    },
    onError: (err) => {
      toast.push({
        title: "Impossible de définir le contact principal",
        description:
          err instanceof EdgeApiError ? err.message : "La requête a échoué",
        tone: "danger",
      });
    },
  });

  const openEdit = (a: CommercialAccount) => {
    setEditForm({
      legalName: a.legalName,
      tradeName: a.tradeName ?? "",
      status: a.status,
      industry: a.industry ?? "",
      country: a.country ?? "",
      website: a.website ?? "",
      ownerAdministratorId: a.ownerAdministratorId ?? "",
    });
    updateMutation.reset();
    setEditOpen(true);
  };

  if (platformLoading) {
    return <EdgeLoadingState label="Chargement de l’espace…" />;
  }
  if (!canRead) {
    return (
      <EdgeForbiddenState description="Nécessite platform:sales:accounts:read." />
    );
  }
  if (accountQuery.isLoading) {
    return <EdgeLoadingState label="Chargement du compte…" />;
  }
  if (accountQuery.isError || !account) {
    return (
      <EdgeErrorState
        error={accountQuery.error ?? new Error("Compte introuvable")}
        onRetry={() => void accountQuery.refetch()}
      />
    );
  }

  const nextStatuses = nextAccountStatuses(account.status);

  return (
    <div
      className="space-y-[var(--space-5)]"
      data-testid="edge-customer-detail"
    >
      <EdgeContextModeBanner domainLabel="Compte 360" />
      <PageHeader
        title={accountDisplayName(account)}
        description={`${account.accountNumber} · Compte commercial (P4) — relation client SaaS, pas un locataire.`}
        back={{ href: "/edge/customers", label: "Clients" }}
        actions={
          <div className="flex flex-wrap gap-2">
            {canUpdate ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => openEdit(account)}
              >
                Modifier le compte
              </Button>
            ) : null}
            <Button asChild size="sm" variant="outline">
              <Link href={`/edge/sales?section=opportunities`}>Ventes</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/edge/work">Centre de tâches</Link>
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          tone={accountStatusTone(account.status)}
          label={accountStatusLabel(account.status)}
        />
        <span className="type-sm text-[var(--text-secondary)]">
          {accountTypeLabel(account.accountType)}
        </span>
        {account.industry ? (
          <span className="type-sm text-[var(--text-muted)]">
            · {account.industry}
          </span>
        ) : null}
      </div>

      <nav
        className="flex flex-wrap gap-1 border-b border-[var(--border)] pb-2"
        aria-label="Sections du compte"
      >
        {PANELS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPanel(p.id)}
            aria-pressed={panel === p.id}
            className={cn(
              "rounded-[var(--radius-sm)] px-3 py-1.5 type-sm transition-colors",
              panel === p.id
                ? "bg-[var(--primary-soft)] font-semibold text-[var(--primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]",
            )}
          >
            {p.label}
          </button>
        ))}
      </nav>

      {panel === "overview" ? (
        <PanelShell
          title="Profil métier"
          description="Détails du compte."
        >
          <KeyValueList
            columns={2}
            items={[
              { label: "Raison sociale", value: account.legalName },
              { label: "Nom commercial", value: account.tradeName ?? "—" },
              {
                label: "Cycle de vie",
                value: accountStatusLabel(account.status),
              },
              {
                label: "Type",
                value: accountTypeLabel(account.accountType),
              },
              { label: "Pays", value: account.country ?? "—" },
              { label: "Ville", value: account.city ?? "—" },
              { label: "Secteur", value: account.industry ?? "—" },
              { label: "Taille de l’entreprise", value: account.companySize ?? "—" },
              {
                label: "Identifiant légal",
                value: account.legalIdentifier
                  ? `${account.legalIdentifier}${
                      account.legalIdentifierType
                        ? ` (${account.legalIdentifierType})`
                        : ""
                    }`
                  : "—",
              },
              {
                label: "Domaine e-mail",
                value: account.emailDomainNormalized ?? "—",
              },
              { label: "Site web", value: account.website ?? "—" },
              {
                label: "Responsable",
                value: account.ownerAdministratorId
                  ? admins.find((a) => a.id === account.ownerAdministratorId)
                      ?.label ?? account.ownerAdministratorId
                  : "Non affecté",
              },
              {
                label: "Périmètre de la verticale",
                value: account.verticalId ?? "Sans périmètre (global)",
              },
              {
                label: "Créé",
                value: account.createdAt
                  ? new Date(account.createdAt).toLocaleString()
                  : "—",
              },
              {
                label: "Mis à jour",
                value: account.updatedAt
                  ? new Date(account.updatedAt).toLocaleString()
                  : "—",
              },
            ]}
          />
        </PanelShell>
      ) : null}

      {panel === "contacts" ? (
        <PanelShell
          title="Contacts"
          description="Parties prenantes de ce compte commercial. Les contacts ne sont pas des utilisateurs de la plateforme."
        >
          {!canContacts ? (
            <p className="type-sm text-[var(--text-muted)]">
              Permission de lecture des contacts manquante.
            </p>
          ) : contactsQuery.isLoading ? (
            <EdgeLoadingState label="Chargement des contacts…" />
          ) : contactsQuery.isError ? (
            <EdgeErrorState
              error={contactsQuery.error}
              onRetry={() => void contactsQuery.refetch()}
            />
          ) : (
            <div className="space-y-3">
              {canManageContacts ? (
                <Button
                  size="sm"
                  onClick={() => {
                    createContactMutation.reset();
                    setContactOpen(true);
                  }}
                >
                  Ajouter un contact
                </Button>
              ) : null}
              {!contacts.length ? (
                <EdgeEmptyState title="Aucun contact pour l’instant" />
              ) : (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-sm)] border border-[var(--border)]">
                  {contacts.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center gap-2 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="type-sm font-medium">
                          {c.firstName} {c.lastName}
                        </p>
                        <p className="type-xs text-[var(--text-muted)]">
                          {c.stakeholderType ?? "Contact"}
                          {c.jobTitle ? ` · ${c.jobTitle}` : ""}
                          {c.emailNormalized ? ` · ${c.emailNormalized}` : ""}
                        </p>
                      </div>
                      {canManageContacts ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={setPrimaryMutation.isPending}
                          onClick={() => setPrimaryMutation.mutate(c.id)}
                        >
                          Définir comme principal
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </PanelShell>
      ) : null}

      {panel === "commercial" ? (
        <PanelShell
          title="Relations commerciales"
          description="Opportunités de ce compte ; modifiez-les dans Ventes."
        >
          {opportunitiesQuery.isLoading ? (
            <EdgeLoadingState label="Chargement des opportunités…" />
          ) : opportunitiesQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Opportunités indisponibles
              {opportunitiesQuery.error instanceof EdgeApiError
                ? `: ${opportunitiesQuery.error.message}`
                : ""}
            </p>
          ) : !opportunities.length ? (
            <EdgeEmptyState title="Aucune opportunité liée" />
          ) : (
            <ul className="space-y-2">
              {opportunities.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/edge/sales/opportunities/${o.id}`}
                    className="type-sm text-[var(--primary)] hover:underline"
                  >
                    {o.name ?? o.id}
                  </Link>
                  {o.status ? (
                    <span className="ml-2 type-xs text-[var(--text-muted)]">
                      {o.status}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </PanelShell>
      ) : null}

      {panel === "subscriptions" ? (
        <PanelShell
          title="Abonnements"
          description="Abonnements de ce compte."
        >
          {!hasEdgePermission(permissions, "platform:subscriptions:read") ? (
            <p className="type-sm text-[var(--text-muted)]">
              Permission de lecture des abonnements manquante.
            </p>
          ) : subscriptionsQuery.isLoading ? (
            <EdgeLoadingState label="Chargement des abonnements…" />
          ) : subscriptionsQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Abonnements indisponibles
            </p>
          ) : !subscriptions.length ? (
            <EdgeEmptyState title="Aucun abonnement lié" />
          ) : (
            <ul className="space-y-2">
              {subscriptions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/edge/subscriptions/${s.id}`}
                    className="type-sm text-[var(--primary)] hover:underline"
                  >
                    {s.planCode ?? s.id}
                  </Link>
                  {s.status ? (
                    <span className="ml-2 type-xs text-[var(--text-muted)]">
                      {s.status}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </PanelShell>
      ) : null}

      {panel === "billing" ? (
        <PanelShell
          title="Facturation"
          description="Comptes de facturation de ce client."
        >
          {!hasEdgePermission(permissions, "platform:billing:accounts:read") ? (
            <p className="type-sm text-[var(--text-muted)]">
              Permission de lecture des comptes de facturation manquante.
            </p>
          ) : billingQuery.isLoading ? (
            <EdgeLoadingState label="Chargement de la facturation…" />
          ) : billingQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Facturation indisponible
            </p>
          ) : !billingAccounts.length ? (
            <EdgeEmptyState title="Aucun compte de facturation lié" />
          ) : (
            <ul className="space-y-2">
              {billingAccounts.map((b) => (
                <li key={b.id} className="type-sm">
                  <Link
                    href="/edge/billing"
                    className="text-[var(--primary)] hover:underline"
                  >
                    {b.id}
                  </Link>
                  {b.status ? (
                    <span className="ml-2 type-xs text-[var(--text-muted)]">
                      {b.status}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </PanelShell>
      ) : null}

      {panel === "tenants" ? (
        <PanelShell
          title="Locataires"
          description="Locataires de ce client ; gérez-les dans Gestion des locataires."
        >
          {!hasEdgePermission(
            permissions,
            "platform:tenant_management:search",
          ) ? (
            <p className="type-sm text-[var(--text-muted)]">
              Permission de lecture de la gestion des locataires manquante.
            </p>
          ) : tenantsQuery.isLoading ? (
            <EdgeLoadingState label="Chargement des locataires…" />
          ) : tenantsQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Locataires indisponibles
            </p>
          ) : !tenants.length ? (
            <EdgeEmptyState title="Aucun locataire lié" />
          ) : (
            <ul className="space-y-2">
              {tenants.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/edge/tenants/${t.id}`}
                    className="type-sm text-[var(--primary)] hover:underline"
                  >
                    {t.name ?? t.id}
                  </Link>
                  {t.status ? (
                    <span className="ml-2 type-xs text-[var(--text-muted)]">
                      {t.status}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </PanelShell>
      ) : null}

      {panel === "activity" ? (
        <PanelShell
          title="Chronologie d’activité"
          description="Ce qui s’est passé sur ce compte, avec sa source."
        >
          {timelineQuery.isLoading ? (
            <EdgeLoadingState label="Chargement de l’activité…" />
          ) : timelineQuery.isError ? (
            <EdgeErrorState
              error={timelineQuery.error}
              onRetry={() => void timelineQuery.refetch()}
            />
          ) : !timeline.length ? (
            <EdgeEmptyState title="Aucun événement de chronologie" />
          ) : (
            <ol className="space-y-3">
              {timeline.map((ev) => (
                <li
                  key={ev.id}
                  className="border-l-2 border-[var(--border)] pl-3"
                >
                  <p className="type-sm font-medium text-[var(--text-primary)]">
                    {ev.title}
                  </p>
                  <p className="type-xs text-[var(--text-muted)]">
                    {ev.eventType} · {ev.provenance}
                    {ev.createdAt
                      ? ` · ${new Date(ev.createdAt).toLocaleString()}`
                      : ""}
                  </p>
                  {ev.body ? (
                    <p className="type-sm text-[var(--text-secondary)]">
                      {ev.body}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </PanelShell>
      ) : null}

      {canUpdate ? (
        <EdgeFormModal
          open={editOpen}
          onOpenChange={setEditOpen}
          title="Modifier le compte commercial"
          description="Met à jour uniquement le compte ; les abonnements et locataires ne sont pas touchés."
          submitting={updateMutation.isPending}
          submitLabel="Enregistrer les modifications"
          error={
            updateMutation.error instanceof EdgeApiError
              ? updateMutation.error.message
              : updateMutation.error
                ? "La mise à jour a échoué"
                : null
          }
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Raison sociale</span>
              <input
                className={fieldControlClass}
                value={editForm.legalName}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, legalName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Nom commercial</span>
              <input
                className={fieldControlClass}
                value={editForm.tradeName}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, tradeName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Statut du cycle de vie</span>
              <Select
                value={editForm.status}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, status: e.target.value }))
                }
              >
                <option value={account.status}>
                  {accountStatusLabel(account.status)} (actuel)
                </option>
                {nextStatuses.map((s) => (
                  <option key={s} value={s}>
                    {accountStatusLabel(s)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Secteur</span>
              <input
                className={fieldControlClass}
                value={editForm.industry}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, industry: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Pays</span>
              <input
                className={fieldControlClass}
                value={editForm.country}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, country: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Site web</span>
              <input
                className={fieldControlClass}
                value={editForm.website}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, website: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Responsable du compte</span>
              <Select
                value={editForm.ownerAdministratorId}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    ownerAdministratorId: e.target.value,
                  }))
                }
                aria-label="Responsable du compte"
              >
                <option value="">Non affecté</option>
                {admins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </EdgeFormModal>
      ) : null}

      {canManageContacts ? (
        <EdgeFormModal
          open={contactOpen}
          onOpenChange={setContactOpen}
          title="Ajouter un contact"
          description="Crée un contact commercial lié à ce compte. N’accorde aucun accès à Edge ni aux locataires."
          submitting={createContactMutation.isPending}
          submitLabel="Créer un contact"
          error={
            createContactMutation.error instanceof EdgeApiError
              ? createContactMutation.error.message
              : createContactMutation.error
                ? "Impossible de créer le contact"
                : null
          }
          onSubmit={(e) => {
            e.preventDefault();
            createContactMutation.mutate();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="type-xs font-medium">Prénom *</span>
              <input
                required
                className={fieldControlClass}
                value={contactForm.firstName}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, firstName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Nom *</span>
              <input
                required
                className={fieldControlClass}
                value={contactForm.lastName}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, lastName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">E-mail</span>
              <input
                type="email"
                className={fieldControlClass}
                value={contactForm.email}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, email: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Fonction</span>
              <input
                className={fieldControlClass}
                value={contactForm.jobTitle}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, jobTitle: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Rôle</span>
              <Select
                value={contactForm.stakeholderType}
                onChange={(e) =>
                  setContactForm((f) => ({
                    ...f,
                    stakeholderType: e.target.value,
                  }))
                }
              >
                {CONTACT_STAKEHOLDER_TYPES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </label>
            <label className="flex items-center gap-2 sm:col-span-2 type-sm">
              <input
                type="checkbox"
                checked={contactForm.setAsPrimary}
                onChange={(e) =>
                  setContactForm((f) => ({
                    ...f,
                    setAsPrimary: e.target.checked,
                  }))
                }
              />
              Définir comme contact principal de ce compte
            </label>
          </div>
        </EdgeFormModal>
      ) : null}
    </div>
  );
}
