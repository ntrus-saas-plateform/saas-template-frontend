"use client";

import { useMemo, useState } from "react";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

function unwrap<T>(payload: unknown): T | undefined {
  if (payload == null) return undefined;
  if (typeof payload === "object" && payload !== null && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function asRows(payload: unknown): Record<string, unknown>[] {
  const inner = unwrap<unknown>(payload);
  if (Array.isArray(inner)) return inner as Record<string, unknown>[];
  const items = (inner as { items?: unknown[] } | undefined)?.items;
  return (items as Record<string, unknown>[] | undefined) ?? [];
}

export default function EdgeBillingPortalPage() {
  const { permissions, isLoading, activeVerticalId } = useEdgePlatform();
  const [accountId, setAccountId] = useState("");

  const canRead = useMemo(
    () =>
      hasEdgePermission(permissions, "platform:billing:portal:read") ||
      hasEdgePermission(permissions, "platform:billing:accounts:read"),
    [permissions],
  );

  const accountsQuery = useQuery({
    queryKey: ["edge", "billing", "accounts", "portal", activeVerticalId],
    queryFn: () =>
      edgeApi.listBillingAccounts({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canRead,
  });

  const portalQuery = useQuery({
    queryKey: ["edge", "billing", "portal", accountId],
    queryFn: () => edgeApi.getBillingPortal(accountId),
    enabled: Boolean(accountId) && canRead,
  });

  const billingAccountPickOptions = useMemo(
    () =>
      asRows(accountsQuery.data).map((a) => ({
        id: String(a.id),
        label: `${String(a.accountNumber ?? a.id)} · ${String(a.currency ?? "")}`,
      })),
    [accountsQuery.data],
  );

  if (isLoading) return <EdgeLoadingState label="Chargement du portail…" />;
  if (!canRead) return <EdgeForbiddenState />;

  const accounts = asRows(accountsQuery.data);
  const portal = unwrap<Record<string, unknown>>(portalQuery.data);
  const invoices = asRows(portal?.invoices);
  const payments = asRows(portal?.payments);
  const methods = asRows(portal?.paymentMethods);
  const credits = asRows(portal?.creditNotes);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Expérience de facturation client
        </p>
        <h1 className="font-display text-3xl tracking-tight">Portail de facturation</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Factures, paiements, avoirs et jetons de moyens de paiement du compte. Les intentions en attente ne sont jamais présentées comme encaissées.
        </p>
        <p className="text-sm">
          <Link
            href="/edge/billing"
            className="text-primary underline-offset-2 hover:underline"
          >
            ← Retour aux opérations de facturation
          </Link>
        </p>
      </header>

      <EdgePermissionGate permission="platform:billing:portal:read">
        <label className="grid max-w-md gap-1 text-sm">
          Compte de facturation
          <ListOrUuidField
            value={accountId}
            onChange={setAccountId}
            options={billingAccountPickOptions}
            placeholder="Sélectionner un compte…"
            fallbackPlaceholder="ID du compte de facturation"
          />
        </label>

        {!accountId ? (
          <EdgeEmptyState
            title="Choisissez un compte de facturation"
            description="Les données du portail concernent un seul compte de facturation."
          />
        ) : portalQuery.isLoading ? (
          <EdgeLoadingState label="Chargement du portail…" />
        ) : portalQuery.isError ? (
          <EdgeErrorState
            description={
              (portalQuery.error as EdgeApiError)?.message ?? "Échec du chargement du portail"
            }
            onRetry={() => void portalQuery.refetch()}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border/70 p-4">
                <p className="text-xs uppercase text-muted-foreground">
                  Solde dû
                </p>
                <p className="mt-2 font-display text-3xl tabular-nums">
                  {String(portal?.openBalance ?? "0")}{" "}
                  <span className="text-base">{String(portal?.currency)}</span>
                </p>
              </div>
              <div className="rounded-xl border border-border/70 p-4">
                <p className="text-xs uppercase text-muted-foreground">
                  Factures
                </p>
                <p className="mt-2 font-display text-3xl tabular-nums">
                  {invoices.length}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 p-4">
                <p className="text-xs uppercase text-muted-foreground">
                  Moyens de paiement
                </p>
                <p className="mt-2 font-display text-3xl tabular-nums">
                  {methods.length}
                </p>
              </div>
            </div>

            <section className="space-y-2">
              <h2 className="text-sm font-medium">Factures</h2>
              {!invoices.length ? (
                <EdgeEmptyState
                  title="Aucune facture"
                  description="Les factures émises pour ce compte apparaîtront ici."
                />
              ) : (
                <ul className="divide-y rounded-xl border border-border/70 text-sm">
                  {invoices.map((inv) => (
                    <li
                      key={String(inv.id)}
                      className="flex justify-between gap-2 p-3"
                    >
                      <span>
                        {String(inv.invoiceNumber)} · dû{" "}
                        {String(inv.amountDue)} {String(inv.currency)}
                      </span>
                      <Badge>{String(inv.status)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-medium">Paiements</h2>
              {!payments.length ? (
                <EdgeEmptyState
                  title="Aucun paiement"
                  description="Les intentions réussies et en attente sont listées avec leur statut réel."
                />
              ) : (
                <ul className="divide-y rounded-xl border border-border/70 text-sm">
                  {payments.map((p) => (
                    <li
                      key={String(p.id)}
                      className="flex justify-between gap-2 p-3"
                    >
                      <span>
                        {String(p.amount)} {String(p.currency)} ·{" "}
                        {String(p.provider)}
                      </span>
                      <Badge>{String(p.status)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-medium">Avoirs</h2>
              {!credits.length ? (
                <EdgeEmptyState
                  title="Aucun avoir"
                  description="Les avoirs émis réduisent le solde sans inventer de remboursement."
                />
              ) : (
                <ul className="divide-y rounded-xl border border-border/70 text-sm">
                  {credits.map((c) => (
                    <li key={String(c.id)} className="p-3">
                      {String(c.creditNoteNumber)} · {String(c.total)}{" "}
                      {String(c.currency)} · {String(c.status)}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-medium">Moyens de paiement (tokenisés)</h2>
              {!methods.length ? (
                <EdgeEmptyState
                  title="Aucun moyen de paiement"
                  description="Les données de carte restent chez le prestataire de paiement ; Edge ne conserve que sa référence."
                />
              ) : (
                <ul className="divide-y rounded-xl border border-border/70 text-sm">
                  {methods.map((m) => (
                    <li key={String(m.id)} className="p-3">
                      {String(m.methodType)} · {String(m.brand ?? "—")} ·••••{" "}
                      {String(m.last4 ?? "----")} · {String(m.status)}
                      {m.isDefault ? " · par défaut" : ""}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </EdgePermissionGate>
    </div>
  );
}
