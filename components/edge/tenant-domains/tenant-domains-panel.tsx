"use client";

/**
 * P7 — Domains of one Product Tenant: its only subdomain, the organizations that share it and
 * its custom domains. Every status shown here was observed by the backend.
 */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeErrorState, EdgeForbiddenState, EdgeLoadingState } from "@/components/edge/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { edgeApi } from "@/lib/api/edge";
import type { TenantDnsRecord, TenantDomain, TenantDomainsDetail } from "@/types/edge-tenant-domains";

export const DOMAINS_READ_PERMISSION = "platform:tenant_domains:read";
export const DOMAINS_OPERATE_PERMISSION = "platform:tenant_domains:operate";

const STATUS: Record<
  TenantDomain["status"],
  { label: string; tone: "default" | "success" | "danger" | "warning" | "info" }
> = {
  RESERVED: { label: "Réservé", tone: "info" },
  PENDING: { label: "Validation en cours", tone: "warning" },
  ACTIVE: { label: "Actif", tone: "success" },
  FAILED: { label: "Échec", tone: "danger" },
  REMOVING: { label: "Retrait en cours", tone: "warning" },
  REMOVED: { label: "Retiré", tone: "default" },
};

const PURPOSE: Record<TenantDnsRecord["purpose"], string> = {
  ROUTING: "Trafic",
  OWNERSHIP: "Propriété",
  CERTIFICATE: "Certificat",
};

export function DomainStatusBadge({ status }: { status: TenantDomain["status"] }) {
  return <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>;
}

const errorText = (e: unknown) => (e instanceof Error ? e.message : "L'action a échoué.");

function DnsRecords({ records }: { records: TenantDnsRecord[] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <p className="mb-1 type-xs text-[var(--text-secondary)]">
        Enregistrements à publier chez le fournisseur DNS du client :
      </p>
      <table className="w-full type-xs">
        <thead className="text-left text-[var(--text-secondary)]">
          <tr>
            {["Rôle", "Type", "Nom", "Valeur"].map((h) => (
              <th key={h} scope="col" className="py-1 pr-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={`${r.type}-${r.name}-${r.value}`} className="border-t border-[var(--border)] align-top">
              <td className="py-1 pr-3">{PURPOSE[r.purpose]}</td>
              <td className="py-1 pr-3 font-mono">{r.type}</td>
              <td className="break-all py-1 pr-3 font-mono">{r.name}</td>
              <td className="break-all py-1 pr-3 font-mono">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function useDomainAction<T>(tenantId: string, run: (input: T) => Promise<unknown>, done?: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      done?.();
      await client.invalidateQueries({ queryKey: ["edge", "provisioning", "tenant-domains"] });
    },
    meta: { tenantId },
  });
}

function CustomDomain({ domain }: { domain: TenantDomain }) {
  const [confirming, setConfirming] = useState(false);
  const check = useDomainAction<void>(domain.productTenantId, () => edgeApi.checkTenantDomain(domain.id));
  const primary = useDomainAction<void>(domain.productTenantId, () =>
    edgeApi.makeTenantDomainPrimary(domain.id),
  );
  const remove = useDomainAction<void>(
    domain.productTenantId,
    () => edgeApi.removeTenantDomain(domain.id, "Retiré depuis la console"),
    () => setConfirming(false),
  );
  const busy = check.isPending || primary.isPending || remove.isPending;
  const error = check.error ?? primary.error ?? remove.error;

  return (
    <li className="py-3" data-testid={`custom-domain-${domain.hostname}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="break-all font-mono type-sm">{domain.hostname}</span>
        <DomainStatusBadge status={domain.status} />
        {domain.isPrimary ? <Badge tone="primary">Principal</Badge> : null}
        <EdgePermissionGate permission={DOMAINS_OPERATE_PERMISSION}>
          <span className="ml-auto flex flex-wrap gap-2">
            {domain.status === "PENDING" || domain.status === "ACTIVE" ? (
              <Button type="button" variant="outline" disabled={busy} onClick={() => check.mutate()}>
                Vérifier
              </Button>
            ) : null}
            {domain.status === "ACTIVE" && !domain.isPrimary ? (
              <Button type="button" variant="outline" disabled={busy} onClick={() => primary.mutate()}>
                Définir comme principal
              </Button>
            ) : null}
            {domain.status !== "REMOVING" ? (
              <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirming(true)}>
                Retirer
              </Button>
            ) : null}
          </span>
        </EdgePermissionGate>
      </div>
      <p className="mt-1 type-xs text-[var(--text-secondary)]">
        Cloudflare : {domain.providerHostnameStatus ?? "non créé"} · Certificat :{" "}
        {domain.providerTlsStatus ?? "non demandé"} · DNS :{" "}
        {domain.dnsStatus === "RESOLVED" ? "résolu" : domain.dnsStatus === "UNRESOLVED" ? "non résolu" : "non vérifié"}
      </p>
      {domain.lastError ? (
        <p className="mt-1 type-sm text-[var(--danger)]">{domain.lastError}</p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-1 type-sm text-[var(--danger)]">
          {errorText(error)}
        </p>
      ) : null}
      {domain.status === "PENDING" && domain.dnsRecords.length > 0 ? (
        <DnsRecords records={domain.dnsRecords} />
      ) : null}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Retirer ${domain.hostname} ?`}
        description="Les utilisateurs ne pourront plus se connecter par cette adresse. Le sous-domaine du tenant reste disponible."
        confirmLabel="Retirer le domaine"
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </li>
  );
}

function AddDomain({ detail }: { detail: TenantDomainsDetail }) {
  const [hostname, setHostname] = useState("");
  const add = useDomainAction<string>(
    detail.productTenantId,
    (value) => edgeApi.addTenantDomain(detail.productTenantId, value),
    () => setHostname(""),
  );
  const used = detail.domains.filter((d) => d.kind === "CUSTOM" && d.status !== "FAILED").length;

  if (!detail.capabilities.customDomains) {
    return (
      <p className="type-sm text-[var(--text-secondary)]" data-testid="custom-domains-unavailable">
        Ajout indisponible : Cloudflare for SaaS n&apos;est pas configuré sur cette plateforme.
      </p>
    );
  }
  if (!detail.provisioned) {
    return (
      <p className="type-sm text-[var(--text-secondary)]">
        Un domaine personnalisé peut être ajouté une fois le tenant actif.
      </p>
    );
  }
  if (used >= detail.maxCustomDomains) {
    return (
      <p className="type-sm text-[var(--text-secondary)]">
        Limite atteinte : {detail.maxCustomDomains} domaine(s) personnalisé(s) pour ce tenant.
      </p>
    );
  }
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate(hostname.trim());
      }}
    >
      <label className="flex min-w-64 flex-1 flex-col gap-1 type-xs text-[var(--text-secondary)]">
        Domaine du client
        <input
          value={hostname}
          onChange={(e) => setHostname(e.target.value)}
          placeholder="erp.client.com"
          required
          minLength={3}
          maxLength={253}
          autoCapitalize="none"
          spellCheck={false}
          className="h-9 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-surface)] px-3 type-sm text-[var(--text-primary)]"
        />
      </label>
      <Button type="submit" disabled={add.isPending || hostname.trim().length < 3}>
        Ajouter le domaine
      </Button>
      {add.isError ? (
        <p role="alert" className="w-full type-sm text-[var(--danger)]">
          {errorText(add.error)}
        </p>
      ) : null}
    </form>
  );
}

function Subdomain({ detail }: { detail: TenantDomainsDetail }) {
  const assign = useDomainAction<void>(detail.productTenantId, () =>
    edgeApi.assignTenantSubdomain(detail.productTenantId),
  );
  const subdomain = detail.domains.find((d) => d.kind === "SUBDOMAIN");
  if (subdomain) {
    return (
      <div className="flex flex-wrap items-center gap-2" data-testid="tenant-subdomain">
        <span className="break-all font-mono type-sm font-medium">{subdomain.hostname}</span>
        <DomainStatusBadge status={subdomain.status} />
        {subdomain.isPrimary ? <Badge tone="primary">Principal</Badge> : null}
        {subdomain.dnsStatus === "UNRESOLVED" ? (
          <Badge tone="warning">DNS non résolu</Badge>
        ) : null}
      </div>
    );
  }
  if (!detail.capabilities.baseDomain) {
    return (
      <p className="type-sm text-[var(--text-secondary)]">
        Aucun domaine de base n&apos;est configuré : les tenants n&apos;ont pas encore de sous-domaine.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <p className="type-sm text-[var(--text-secondary)]">Ce tenant n&apos;a pas encore de sous-domaine.</p>
      {detail.provisioned ? (
        <EdgePermissionGate permission={DOMAINS_OPERATE_PERMISSION}>
          <Button type="button" variant="outline" disabled={assign.isPending} onClick={() => assign.mutate()}>
            Attribuer un sous-domaine
          </Button>
        </EdgePermissionGate>
      ) : null}
      {assign.isError ? (
        <p role="alert" className="type-sm text-[var(--danger)]">
          {errorText(assign.error)}
        </p>
      ) : null}
    </div>
  );
}

function PanelContent({ tenantId }: { tenantId: string }) {
  const query = useQuery({
    queryKey: ["edge", "provisioning", "tenant-domains", tenantId],
    queryFn: async () => (await edgeApi.getTenantDomains(tenantId)).data,
    refetchInterval: (q) =>
      q.state.data?.domains.some((d) => ["RESERVED", "PENDING", "REMOVING"].includes(d.status))
        ? 10_000
        : 60_000,
  });
  if (query.isLoading) return <EdgeLoadingState label="Chargement des domaines…" />;
  if (query.isError || !query.data)
    return <EdgeErrorState title="Domaines indisponibles" error={query.error} onRetry={() => query.refetch()} />;
  const detail = query.data;
  const address = detail.domains.find((d) => d.isPrimary)?.hostname ?? null;
  const custom = detail.domains.filter((d) => d.kind === "CUSTOM");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Sous-domaine du tenant" />
        <CardBody>
          <Subdomain detail={detail} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Organisations" />
        <CardBody>
          {detail.organizations.length === 0 ? (
            <p className="type-sm text-[var(--text-secondary)]">Aucune organisation créée pour le moment.</p>
          ) : (
            <>
              <p className="mb-2 type-xs text-[var(--text-secondary)]">
                Toutes les organisations du tenant partagent la même adresse.
              </p>
              <ul className="divide-y divide-[var(--border)]">
                {detail.organizations.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center gap-2 py-2 type-sm">
                    <span className="font-medium">{o.name}</span>
                    {o.isPrimary ? <Badge>Principale</Badge> : null}
                    <span className="ml-auto break-all font-mono type-xs">{address ?? "—"}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Domaines personnalisés" />
        <CardBody>
          {custom.length > 0 ? (
            <ul className="mb-4 divide-y divide-[var(--border)]">
              {custom.map((d) => (
                <CustomDomain key={d.id} domain={d} />
              ))}
            </ul>
          ) : null}
          <EdgePermissionGate permission={DOMAINS_OPERATE_PERMISSION}>
            <AddDomain detail={detail} />
          </EdgePermissionGate>
        </CardBody>
      </Card>
    </div>
  );
}

export function TenantDomainsPanel({ tenantId }: { tenantId: string }) {
  return (
    <EdgePermissionGate
      permission={DOMAINS_READ_PERMISSION}
      fallback={<EdgeForbiddenState description={`La permission ${DOMAINS_READ_PERMISSION} est requise.`} />}
    >
      <PanelContent tenantId={tenantId} />
    </EdgePermissionGate>
  );
}
