import type { Metadata } from "next";
import { EdgeTenantDomainsModule } from "@/components/edge/tenant-domains/tenant-domains-module";

export const metadata: Metadata = { title: "Domaines des tenants | Edge Console" };

export default function EdgeTenantDomainsPage() {
  return (
    <div className="space-y-6 p-6" data-testid="edge-tenant-domains-page">
      <div>
        <h1 className="text-2xl font-semibold">Domaines des tenants</h1>
        <p className="text-sm text-muted-foreground">
          Un sous-domaine par tenant, commun à toutes ses organisations, et ses domaines personnalisés.
        </p>
      </div>
      <EdgeTenantDomainsModule />
    </div>
  );
}
