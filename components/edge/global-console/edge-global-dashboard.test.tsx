/** @vitest-environment jsdom */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { edgePlatformTestDefaults } from "@/lib/edge/test-platform-mock";

const listProducts = vi.fn();
const listVerticals = vi.fn();
const getTenantPortfolioAnalytics = vi.fn();
const getSubscriptionOverview = vi.fn();
const getBillingOverview = vi.fn();
const getSalesOverview = vi.fn();
const getAcquisitionOverview = vi.fn();
const getOperationsOverview = vi.fn();
const listOperationalAlerts = vi.fn();
const getProvisioningRequestStats = vi.fn();
const listBackends = vi.fn();
const getRuntimeStatus = vi.fn();
const listWorkflowTasks = vi.fn();
const listOperationalExceptions = vi.fn();
const getRevenueOverview = vi.fn();

vi.mock("@/lib/api/edge", () => ({
  edgeApi: {
    listProducts: (...a: unknown[]) => listProducts(...a),
    listVerticals: (...a: unknown[]) => listVerticals(...a),
    getTenantPortfolioAnalytics: (...a: unknown[]) =>
      getTenantPortfolioAnalytics(...a),
    getSubscriptionOverview: (...a: unknown[]) => getSubscriptionOverview(...a),
    getBillingOverview: (...a: unknown[]) => getBillingOverview(...a),
    getSalesOverview: (...a: unknown[]) => getSalesOverview(...a),
    getAcquisitionOverview: (...a: unknown[]) => getAcquisitionOverview(...a),
    getOperationsOverview: (...a: unknown[]) => getOperationsOverview(...a),
    listOperationalAlerts: (...a: unknown[]) => listOperationalAlerts(...a),
    getProvisioningRequestStats: (...a: unknown[]) =>
      getProvisioningRequestStats(...a),
    listBackends: (...a: unknown[]) => listBackends(...a),
    getRuntimeStatus: (...a: unknown[]) => getRuntimeStatus(...a),
    listWorkflowTasks: (...a: unknown[]) => listWorkflowTasks(...a),
    listOperationalExceptions: (...a: unknown[]) =>
      listOperationalExceptions(...a),
    getRevenueOverview: (...a: unknown[]) => getRevenueOverview(...a),
  },
}));

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => mockPlatform,
}));

vi.mock("@/providers/edge-session-provider", () => ({
  useEdgeSession: () => ({ user: { email: "admin@okapi.test", name: "Admin." } }),
}));

let mockPlatform: Record<string, unknown> = {};

import { EdgeGlobalDashboard } from "./edge-global-dashboard";

function renderDash() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <EdgeGlobalDashboard />
    </QueryClientProvider>,
  );
}

describe("EdgeGlobalDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPlatform = edgePlatformTestDefaults({
      permissions: [
        "platform:products:read",
        "platform:verticals:read",
        "platform:tenant_management:analytics:read",
        "platform:subscriptions:read",
        "platform:billing:reports:read",
        "platform:sales:accounts:read",
        "platform:operations:overview:read",
        "platform:operations:alerts:read",
        "platform:provisioning_requests:read",
        "platform:backends:read",
        "workspace:read",
        "platform:workflow_task:read",
        "platform:operations:risks:read",
        "platform:revenue:read",
      ],
      me: { displayName: "Platform Admin" },
      workspaces: [{ vertical: { id: "v1", displayName: "Pharma", code: "PH" } }],
    });

    listProducts.mockResolvedValue({ data: [], pagination: { total: 12 } });
    listVerticals.mockResolvedValue({
      data: [
        { id: "1", status: "ACTIVE" },
        { id: "2", status: "DRAFT" },
      ],
      pagination: { total: 2 },
    });
    getTenantPortfolioAnalytics.mockResolvedValue({
      data: {
        total: 40,
        active: 30,
        provisioning: 5,
        pendingReview: 2,
        exceptionsActive: 1,
        degraded: 1,
      },
    });
    getSubscriptionOverview.mockResolvedValue({
      data: { total: 20, active: 15 },
    });
    getBillingOverview.mockResolvedValue({ data: { openInvoices: 3 } });
    getSalesOverview.mockResolvedValue({ data: { accountsTotal: 9 } });
    getAcquisitionOverview.mockResolvedValue({ data: { applicationsOpen: 4 } });
    getOperationsOverview.mockResolvedValue({
      data: {
        availability: "HEALTHY",
        catalog: { totalServices: 8 },
        alerts: { activeCount: 1 },
        incidents: { openCount: 0, majorCount: 0 },
      },
    });
    listOperationalAlerts.mockResolvedValue({
      data: {
        items: [
          {
            id: "alert-1",
            title: "CPU spike",
            severity: "HIGH",
            status: "OPEN",
            incidentId: "inc-42",
          },
        ],
        total: 1,
      },
    });
    getProvisioningRequestStats.mockResolvedValue({
      data: {
        total: 7,
        requested: 2,
        accepted: 3,
        rejected: 0,
        cancelled: 0,
        failed: 2,
      },
    });
    listBackends.mockResolvedValue({
      data: [{ id: "bb1", name: "Core BB", code: "BB", lifecycleStatus: "ACTIVE" }],
    });
    getRuntimeStatus.mockResolvedValue({
      data: { businessBackend: { status: "CONNECTED" } },
    });
    listWorkflowTasks.mockResolvedValue({ total: 3, items: [] });
    listOperationalExceptions.mockResolvedValue({ total: 2, items: [] });
    getRevenueOverview.mockResolvedValue({
      data: { availability: "UNAVAILABLE", asOf: new Date().toISOString(), metrics: [] },
    });
  });

  it("renders ecosystem metrics from APIs and deep-links alerts", async () => {
    renderDash();

    await waitFor(() => {
      expect(screen.getByText("Écosystème")).toBeTruthy();
    });

    await waitFor(() => {
      expect(screen.getByText("40")).toBeTruthy();
    });

    expect(screen.getByTestId("edge-global-dashboard-refresh")).toBeTruthy();
    expect(listVerticals).toHaveBeenCalled();
    expect(getTenantPortfolioAnalytics).toHaveBeenCalledWith();

    const alertLink = await screen.findByRole("link", { name: /CPU spike/i });
    expect(alertLink.getAttribute("href")).toBe(
      "/edge/operations?incident=inc-42",
    );
  });

  it("shows Unavailable for failed commercial overview", async () => {
    getSubscriptionOverview.mockRejectedValue(new Error("boom"));
    renderDash();
    await waitFor(() => {
      expect(screen.getAllByText("Indisponible").length).toBeGreaterThan(0);
    });
  });

  it("surfaces Work Hub workflow and exception attention counts", async () => {
    renderDash();
    await waitFor(() => {
      expect(screen.getByText("Centre de tâches et workflows")).toBeTruthy();
    });
    expect(listWorkflowTasks).toHaveBeenCalled();
    expect(listOperationalExceptions).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByText("Tâches de workflow ouvertes")).toBeTruthy();
      expect(screen.getByText("Exceptions ouvertes")).toBeTruthy();
    });
    expect(screen.getAllByText("3").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", { name: /Ouvrir le centre de tâches/i }).getAttribute("href"),
    ).toBe("/edge/work");
  });

  it("does not invent revenue when P11 reports UNAVAILABLE", async () => {
    renderDash();
    await waitFor(() => {
      expect(getRevenueOverview).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Ouvrir les revenus" })).toBeTruthy();
    });
    const card = screen.getByRole("link", { name: "Ouvrir les revenus" }).closest("div");
    expect(card?.parentElement?.textContent).toMatch(/Indisponible/i);
    expect(card?.parentElement?.textContent).not.toMatch(/\$\s?\d/);
  });
});
