import type { Metadata } from "next";
import { EdgeTenantRunsModule } from "@/components/edge/tenant-provisioning/tenant-runs-module";

export const metadata: Metadata = { title: "Exécutions de provisionnement | Console Edge" };

export default function EdgeTenantRunsPage() {
  return (
    <div className="space-y-6 p-6" data-testid="edge-tenant-runs-page">
      <div>
        <h1 className="text-2xl font-semibold">Provisioning des tenants</h1>
        <p className="text-sm text-muted-foreground">
          Chaque demande autorisée est exécutée de bout en bout par le backend, étape par étape.
        </p>
      </div>
      <EdgeTenantRunsModule />
    </div>
  );
}
