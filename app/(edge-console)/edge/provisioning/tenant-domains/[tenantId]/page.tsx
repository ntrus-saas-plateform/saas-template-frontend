import type { Metadata } from "next";
import Link from "next/link";
import { TenantDomainsPanel } from "@/components/edge/tenant-domains/tenant-domains-panel";

export const metadata: Metadata = { title: "Domaines d’un locataire | Console Edge" };

export default async function EdgeTenantDomainPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <div className="space-y-6 p-6" data-testid="edge-tenant-domain-page">
      <div>
        <Link href="/edge/provisioning/tenant-domains" className="type-xs text-[var(--primary)] hover:underline">
          ← Domaines des tenants
        </Link>
        <h1 className="text-2xl font-semibold">Domaines d’un locataire</h1>
        <p className="break-all font-mono type-xs text-[var(--text-secondary)]">{tenantId}</p>
      </div>
      <TenantDomainsPanel tenantId={tenantId} />
    </div>
  );
}
