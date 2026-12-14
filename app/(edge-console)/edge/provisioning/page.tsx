import type { Metadata } from "next";
import { EdgeProvisioningOverviewModule } from "@/components/edge/provisioning-overview/provisioning-overview-module";

export const metadata: Metadata = {
  title: "Provisioning Overview | Edge Console",
  description:
    "Vue d'ensemble du provisioning et du cycle de vie des Product Tenants (P7)",
};

/**
 * Edge Admin Console — Provisioning Overview (P7, spec §3).
 * Read-only: indicators are derived server-side from domain states.
 */
export default function EdgeProvisioningOverviewPage() {
  return (
    <div className="space-y-6 p-6" data-testid="edge-provisioning-overview-page">
      <div>
        <h1 className="text-2xl font-semibold">Vue d&apos;ensemble du provisioning</h1>
        <p className="text-sm text-muted-foreground">
          État technique des Product Tenants : demandes, workflows, activations,
          ressources et divergences. L&apos;état commercial (P5) et financier (P6)
          reste distinct.
        </p>
      </div>
      <EdgeProvisioningOverviewModule />
    </div>
  );
}
