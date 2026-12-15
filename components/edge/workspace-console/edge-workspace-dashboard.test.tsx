/** @vitest-environment jsdom */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { edgePlatformTestDefaults } from "@/lib/edge/test-platform-mock";

const getTenantPortfolioAnalytics = vi.fn();
const getSubscriptionOverview = vi.fn();
const getBillingOverview = vi.fn();
const getSalesOverview = vi.fn();
const getAcquisitionOverview = vi.fn();
const getOperationsOverview = vi.fn();
const listOperationalAlerts = vi.fn();
const listProvisioningRequests = vi.fn();
const getProvisioningRequestStats = vi.fn();
const getRevenueOverview = vi.fn();
const getRuntimeStatus = vi.fn();

vi.mock("@/lib/api/edge", () => ({
  edgeApi: {
    getTenantPortfolioAnalytics: (...a: unknown[]) =>
      getTenantPortfolioAnalytics(...a),
    getSubscriptionOverview: (...a: unknown[]) => getSubscriptionOverview(...a),
    getBillingOverview: (...a: unknown[]) => getBillingOverview(...a),
    getSalesOverview: (...a: unknown[]) => getSalesOverview(...a),
    getAcquisitionOverview: (...a: unknown[]) => getAcquisitionOverview(...a),
    getOperationsOverview: (...a: unknown[]) => getOperationsOverview(...a),
    listOperationalAlerts: (...a: unknown[]) => listOperationalAlerts(...a),
    listProvisioningRequests: (...a: unknown[]) =>
      listProvisioningRequests(...a),
    getProvisioningRequestStats: (...a: unknown[]) =>
      getProvisioningRequestStats(...a),
    getRevenueOverview: (...a: unknown[]) => getRevenueOverview(...a),
    getRuntimeStatus: (...a: unknown[]) => getRuntimeStatus(...a),
  },
}));

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => mockPlatform,
}));

vi.mock("@/components/feedback/toast", () => ({
  useToast: () => ({ push: vi.fn() }),
}));

let mockPlatform: Record<string, unknown> = {};

import { EdgeWorkspaceDashboard } from "./edge-workspace-dashboard";

function renderDash() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <EdgeWorkspaceDashboard />
    </QueryClientProvider>,
  );
}

describe("EdgeWorkspaceDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPlatform = edgePlatformTestDefaults({
      chromeMode: "workspace",
      activeVerticalId: "v-pharma",
      activeWorkspace: {
        vertical: {
          id: "v-pharma",
          displayName: "Pharmacie",
          code: "PHARM",
          status: "ACTIVE",
        },
      },
      permissions: [
        "platform:tenant_management:analytics:read",
        "platform:subscriptions:read",
        "platform:billing:reports:read",
        "platform:sales:accounts:read",
        "platform:operations:overview:read",
        "platform:operations:alerts:read",
        "platform:provisioning_requests:read",
        "workspace:read",
      ],
    });

    getTenantPortfolioAnalytics.mockResolvedValue({
      data: { total: 5, active: 4, provisioning: 1 },
    });
    getSubscriptionOverview.mockResolvedValue({
      data: { total: 8, active: 6 },
    });
    getBillingOverview.mockResolvedValue({ data: { openInvoices: 2 } });
    getSalesOverview.mockResolvedValue({ data: { accountsTotal: 3 } });
    getAcquisitionOverview.mockResolvedValue({
      data: { applicationsOpen: 1 },
    });
    getOperationsOverview.mockResolvedValue({
      data: {
        availability: "HEALTHY",
        catalog: { totalServices: 2 },
        alerts: { activeCount: 1 },
        incidents: { openCount: 0, majorCount: 0 },
      },
    });
    listOperationalAlerts.mockResolvedValue({ data: { items: [], total: 0 } });
    listProvisioningRequests.mockResolvedValue({
      data: { items: [], total: 9 },
    });
    getProvisioningRequestStats.mockResolvedValue({
      data: {
        total: 9,
        requested: 1,
        accepted: 5,
        rejected: 0,
        cancelled: 0,
        failed: 3,
      },
    });
    getRevenueOverview.mockResolvedValue({ data: { mrr: 1000 } });
    getRuntimeStatus.mockResolvedValue({
      data: {
        businessBackend: { status: "CONNECTED" },
        verticals: [],
        checkedAt: new Date().toISOString(),
      },
    });
  });

  it("loads vertical-scoped portfolio metrics", async () => {
    renderDash();
    await waitFor(() => {
      expect(screen.getByTestId("edge-workspace-dashboard")).toBeTruthy();
    });
    await waitFor(() => {
      expect(getTenantPortfolioAnalytics).toHaveBeenCalledWith({
        verticalId: "v-pharma",
      });
    });
    expect(getSubscriptionOverview).toHaveBeenCalledWith({
      verticalId: "v-pharma",
    });
    expect(getProvisioningRequestStats).toHaveBeenCalledWith({
      verticalId: "v-pharma",
    });
    expect(listOperationalAlerts).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "v-pharma" }),
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Pharmacie" }),
    ).toBeTruthy();
  });

  it("shows empty state without active workspace", () => {
    mockPlatform = edgePlatformTestDefaults({
      chromeMode: "global",
      activeVerticalId: null,
      activeWorkspace: null,
    });
    renderDash();
    expect(screen.getByText(/Aucun espace actif/i)).toBeTruthy();
  });
});
