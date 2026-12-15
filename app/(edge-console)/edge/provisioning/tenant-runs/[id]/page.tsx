import type { Metadata } from "next";
import Link from "next/link";
import { EdgeTenantRunDetailModule } from "@/components/edge/tenant-provisioning/tenant-run-detail-module";

export const metadata: Metadata = { title: "Provisionnement d’un locataire | Console Edge" };

export default async function EdgeTenantRunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="space-y-6 p-6" data-testid="edge-tenant-run-page">
      <div>
        <Link href="/edge/provisioning/tenant-runs" className="type-xs text-[var(--primary)] hover:underline">
          ← Provisioning des tenants
        </Link>
        <h1 className="text-2xl font-semibold">Provisionnement d’un locataire</h1>
      </div>
      <EdgeTenantRunDetailModule id={id} />
    </div>
  );
}
