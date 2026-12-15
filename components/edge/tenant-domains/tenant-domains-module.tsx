"use client";

/** P7 — Domains of all Product Tenants. */
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { Badge } from "@/components/ui/badge";
import { edgeApi } from "@/lib/api/edge";
import { DOMAINS_READ_PERMISSION, DomainStatusBadge } from "./tenant-domains-panel";

const PAGE_SIZE = 100;

function DomainsContent() {
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search.trim());
  const query = useQuery({
    queryKey: ["edge", "provisioning", "tenant-domains", { q }],
    queryFn: () => edgeApi.listTenantDomains({ q: q || undefined, limit: PAGE_SIZE }),
    refetchInterval: 30_000,
  });
  const items = query.data?.data ?? [];
  const total = query.data?.pagination?.total ?? items.length;

  return (
    <div className="space-y-4">
      <label className="flex max-w-md flex-col gap-1 type-xs text-[var(--text-secondary)]">
        Rechercher un domaine ou un identifiant de locataire
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-surface)] px-3 type-sm text-[var(--text-primary)]"
        />
      </label>
      {query.isLoading ? (
        <EdgeLoadingState label="Chargement des domaines…" />
      ) : query.isError ? (
        <EdgeErrorState title="Domaines indisponibles" error={query.error} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EdgeEmptyState
          title="Aucun domaine"
          description={
            q
              ? "Aucun domaine ne correspond à cette recherche."
              : "Le sous-domaine d'un tenant est créé pendant son provisioning."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--border)]">
          <table className="w-full type-sm">
            <thead className="text-left type-xs text-[var(--text-secondary)]">
              <tr>
                {["Domaine", "Type", "État", "Locataire"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="border-t border-[var(--border)] align-top">
                  <td className="break-all px-3 py-2 font-mono">
                    <Link
                      href={`/edge/provisioning/tenant-domains/${d.productTenantId}`}
                      className="text-[var(--primary)] underline-offset-2 hover:underline"
                    >
                      {d.hostname}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{d.kind === "SUBDOMAIN" ? "Sous-domaine" : "Personnalisé"}</td>
                  <td className="px-3 py-2">
                    <span className="flex flex-wrap gap-1">
                      <DomainStatusBadge status={d.status} />
                      {d.isPrimary ? <Badge tone="primary">Principal</Badge> : null}
                    </span>
                    {d.lastError ? (
                      <span className="block type-xs text-[var(--danger)]">{d.lastError}</span>
                    ) : null}
                  </td>
                  <td className="break-all px-3 py-2 font-mono type-xs">{d.productTenantId}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {total > items.length ? (
            <p className="border-t border-[var(--border)] px-3 py-2 type-xs text-[var(--text-muted)]">
              {items.length} domaines affichés sur {total}. Utilisez la recherche pour trouver les autres.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function EdgeTenantDomainsModule() {
  return (
    <EdgePermissionGate
      permission={DOMAINS_READ_PERMISSION}
      fallback={<EdgeForbiddenState description={`La permission ${DOMAINS_READ_PERMISSION} est requise.`} />}
    >
      <DomainsContent />
    </EdgePermissionGate>
  );
}
