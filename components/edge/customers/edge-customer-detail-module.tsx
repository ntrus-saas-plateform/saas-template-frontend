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
  { id: "overview", label: "Overview" },
  { id: "contacts", label: "Contacts" },
  { id: "commercial", label: "Commercial" },
  { id: "subscriptions", label: "Subscriptions" },
  { id: "billing", label: "Billing" },
  { id: "tenants", label: "Tenants" },
  { id: "activity", label: "Activity" },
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
        title: "Account updated",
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
      toast.push({ title: "Contact created", tone: "success" });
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
      toast.push({ title: "Primary contact updated", tone: "success" });
    },
    onError: (err) => {
      toast.push({
        title: "Could not set primary contact",
        description:
          err instanceof EdgeApiError ? err.message : "Request failed",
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
    return <EdgeLoadingState label="Loading workspace…" />;
  }
  if (!canRead) {
    return (
      <EdgeForbiddenState description="Requires platform:sales:accounts:read." />
    );
  }
  if (accountQuery.isLoading) {
    return <EdgeLoadingState label="Loading account…" />;
  }
  if (accountQuery.isError || !account) {
    return (
      <EdgeErrorState
        error={accountQuery.error ?? new Error("Account not found")}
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
      <EdgeContextModeBanner domainLabel="Account 360" />
      <PageHeader
        title={accountDisplayName(account)}
        description={`${account.accountNumber} · Commercial account (P4) — SaaS customer relationship, not a tenant.`}
        back={{ href: "/edge/customers", label: "Customers" }}
        actions={
          <div className="flex flex-wrap gap-2">
            {canUpdate ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => openEdit(account)}
              >
                Edit account
              </Button>
            ) : null}
            <Button asChild size="sm" variant="outline">
              <Link href={`/edge/sales?section=opportunities`}>Sales</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/edge/work">Work Hub</Link>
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
        aria-label="Account sections"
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
          title="Business profile"
          description="Authoritative P4 commercial account fields."
        >
          <KeyValueList
            columns={2}
            items={[
              { label: "Legal name", value: account.legalName },
              { label: "Trade name", value: account.tradeName ?? "—" },
              {
                label: "Lifecycle",
                value: accountStatusLabel(account.status),
              },
              {
                label: "Type",
                value: accountTypeLabel(account.accountType),
              },
              { label: "Country", value: account.country ?? "—" },
              { label: "City", value: account.city ?? "—" },
              { label: "Industry", value: account.industry ?? "—" },
              { label: "Company size", value: account.companySize ?? "—" },
              {
                label: "Legal ID",
                value: account.legalIdentifier
                  ? `${account.legalIdentifier}${
                      account.legalIdentifierType
                        ? ` (${account.legalIdentifierType})`
                        : ""
                    }`
                  : "—",
              },
              {
                label: "Email domain",
                value: account.emailDomainNormalized ?? "—",
              },
              { label: "Website", value: account.website ?? "—" },
              {
                label: "Owner",
                value: account.ownerAdministratorId
                  ? admins.find((a) => a.id === account.ownerAdministratorId)
                      ?.label ?? account.ownerAdministratorId
                  : "Unassigned",
              },
              {
                label: "Vertical scope",
                value: account.verticalId ?? "Unscoped (global)",
              },
              {
                label: "Created",
                value: account.createdAt
                  ? new Date(account.createdAt).toLocaleString()
                  : "—",
              },
              {
                label: "Updated",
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
          description="Stakeholders for this commercial account. Contacts are not platform users."
        >
          {!canContacts ? (
            <p className="type-sm text-[var(--text-muted)]">
              Missing contacts read permission.
            </p>
          ) : contactsQuery.isLoading ? (
            <EdgeLoadingState label="Loading contacts…" />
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
                  Add contact
                </Button>
              ) : null}
              {!contacts.length ? (
                <EdgeEmptyState title="No contacts yet" />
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
                          Set primary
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
          title="Commercial relationships"
          description="Opportunities remain owned by Sales (P4). This panel is a read model."
        >
          {opportunitiesQuery.isLoading ? (
            <EdgeLoadingState label="Loading opportunities…" />
          ) : opportunitiesQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Opportunities unavailable
              {opportunitiesQuery.error instanceof EdgeApiError
                ? `: ${opportunitiesQuery.error.message}`
                : ""}
            </p>
          ) : !opportunities.length ? (
            <EdgeEmptyState title="No linked opportunities" />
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
          title="Subscriptions"
          description="Authoritative subscription records from P5 — not duplicated here."
        >
          {!hasEdgePermission(permissions, "platform:subscriptions:read") ? (
            <p className="type-sm text-[var(--text-muted)]">
              Missing subscriptions read permission.
            </p>
          ) : subscriptionsQuery.isLoading ? (
            <EdgeLoadingState label="Loading subscriptions…" />
          ) : subscriptionsQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Subscriptions unavailable
            </p>
          ) : !subscriptions.length ? (
            <EdgeEmptyState title="No linked subscriptions" />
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
          title="Billing"
          description="Billing accounts linked by commercialAccountId (P6 SoT)."
        >
          {!hasEdgePermission(permissions, "platform:billing:accounts:read") ? (
            <p className="type-sm text-[var(--text-muted)]">
              Missing billing accounts read permission.
            </p>
          ) : billingQuery.isLoading ? (
            <EdgeLoadingState label="Loading billing…" />
          ) : billingQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Billing unavailable
            </p>
          ) : !billingAccounts.length ? (
            <EdgeEmptyState title="No linked billing accounts" />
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
          title="Tenants"
          description="Provisioned vertical environments referencing this account. Tenant Management remains SoT."
        >
          {!hasEdgePermission(
            permissions,
            "platform:tenant_management:search",
          ) ? (
            <p className="type-sm text-[var(--text-muted)]">
              Missing tenant management read permission.
            </p>
          ) : tenantsQuery.isLoading ? (
            <EdgeLoadingState label="Loading tenants…" />
          ) : tenantsQuery.isError ? (
            <p className="type-sm text-[var(--warning)]" role="status">
              Tenants unavailable
            </p>
          ) : !tenants.length ? (
            <EdgeEmptyState title="No linked tenants" />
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
          title="Activity timeline"
          description="Provenanced P4 timeline events for this account."
        >
          {timelineQuery.isLoading ? (
            <EdgeLoadingState label="Loading activity…" />
          ) : timelineQuery.isError ? (
            <EdgeErrorState
              error={timelineQuery.error}
              onRetry={() => void timelineQuery.refetch()}
            />
          ) : !timeline.length ? (
            <EdgeEmptyState title="No timeline events" />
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
          title="Edit commercial account"
          description="Updates P4 account fields only. Does not suspend subscriptions or tenants."
          submitting={updateMutation.isPending}
          submitLabel="Save changes"
          error={
            updateMutation.error instanceof EdgeApiError
              ? updateMutation.error.message
              : updateMutation.error
                ? "Update failed"
                : null
          }
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Legal name</span>
              <input
                className={fieldControlClass}
                value={editForm.legalName}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, legalName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Trade name</span>
              <input
                className={fieldControlClass}
                value={editForm.tradeName}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, tradeName: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Lifecycle status</span>
              <Select
                value={editForm.status}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, status: e.target.value }))
                }
              >
                <option value={account.status}>
                  {accountStatusLabel(account.status)} (current)
                </option>
                {nextStatuses.map((s) => (
                  <option key={s} value={s}>
                    {accountStatusLabel(s)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Industry</span>
              <input
                className={fieldControlClass}
                value={editForm.industry}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, industry: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs font-medium">Country</span>
              <input
                className={fieldControlClass}
                value={editForm.country}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, country: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Website</span>
              <input
                className={fieldControlClass}
                value={editForm.website}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, website: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Account owner</span>
              <Select
                value={editForm.ownerAdministratorId}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    ownerAdministratorId: e.target.value,
                  }))
                }
                aria-label="Account owner"
              >
                <option value="">Unassigned</option>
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
          title="Add contact"
          description="Creates a sales contact linked to this account. Does not grant Edge or tenant access."
          submitting={createContactMutation.isPending}
          submitLabel="Create contact"
          error={
            createContactMutation.error instanceof EdgeApiError
              ? createContactMutation.error.message
              : createContactMutation.error
                ? "Could not create contact"
                : null
          }
          onSubmit={(e) => {
            e.preventDefault();
            createContactMutation.mutate();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="type-xs font-medium">First name *</span>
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
              <span className="type-xs font-medium">Last name *</span>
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
              <span className="type-xs font-medium">Email</span>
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
              <span className="type-xs font-medium">Job title</span>
              <input
                className={fieldControlClass}
                value={contactForm.jobTitle}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, jobTitle: e.target.value }))
                }
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="type-xs font-medium">Role</span>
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
              Set as primary contact role for this account
            </label>
          </div>
        </EdgeFormModal>
      ) : null}
    </div>
  );
}
