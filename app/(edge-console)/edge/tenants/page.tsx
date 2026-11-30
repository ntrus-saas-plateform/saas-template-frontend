import type { Metadata } from "next";
import { EdgeTenantManagementModule } from "@/components/edge/tenant-management/edge-tenant-management-module";

export const metadata: Metadata = {
  title: "Tenant Management | Edge Console",
  description:
    "Advanced tenant registry, governance queues, and portfolio analytics (P8)",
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
