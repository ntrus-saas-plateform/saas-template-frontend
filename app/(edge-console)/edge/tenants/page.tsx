import type { Metadata } from "next";
import { EdgeTenantManagementModule } from "@/components/edge/tenant-management/edge-tenant-management-module";

export const metadata: Metadata = {
  title: "Gestion des locataires | Console Edge",
  description:
    "Locataires clients, files de gouvernance et analytique du portefeuille",
};

/**
 * Edge Admin Console — Tenant Management Center (P8).
 * Shell already pads content; module provides studio chrome + context banner.
 */
export default function EdgeTenantManagementPage() {
  return (
    <div data-testid="edge-tenant-management-page">
      <EdgeTenantManagementModule />
    </div>
  );
}
