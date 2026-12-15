"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import { EdgeTenantDetailModule } from "@/components/edge/tenant-management/edge-tenant-detail-module";

export default function EdgeTenantDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  return (
    <div className="space-y-[var(--space-4)]" data-testid="edge-tenant-detail-page">
      <EdgeContextModeBanner domainLabel="Détail du locataire" />
      <div className="flex flex-col gap-2">
        <Link
          href="/edge/tenants"
          className="type-sm text-[var(--primary)] hover:underline"
        >
          ← Gestion des locataires
        </Link>
        <h1 className="type-xl font-semibold text-[var(--text-primary)]">
          Détail du locataire
        </h1>
        <p className="type-sm text-[var(--text-secondary)]">
          Vue 360° du tenant — fraîcheur UNKNOWN/STALE affichée telle quelle.
        </p>
      </div>
      {id ? (
        <EdgeTenantDetailModule tenantId={id} />
      ) : (
        <p className="type-sm text-[var(--text-muted)]">ID du locataire manquant.</p>
      )}
    </div>
  );
}
