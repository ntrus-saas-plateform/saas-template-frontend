import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { EdgeWorkHub } from "./edge-work-hub";

const edgeApiMocks = vi.hoisted(() => ({
  listWorkflowInstances: vi.fn(),
  listWorkflowDeadLetters: vi.fn(),
  listWorkflowSteps: vi.fn(),
  listWorkflowHistory: vi.fn(),
  listWorkflowCheckpoints: vi.fn(),
  listWorkflowCompensations: vi.fn(),
  listWorkflowTasks: vi.fn(),
  listOperationalTasks: vi.fn(),
  listSalesApprovals: vi.fn(),
  listSubscriptionApprovals: vi.fn(),
  listChanges: vi.fn(),
  listOperationalExceptions: vi.fn(),
  listTenantExceptions: vi.fn(),
  listReconciliationExceptions: vi.fn(),
  listRecoveryOperations: vi.fn(),
  listOperationalAlerts: vi.fn(),
  listNotificationDeliveries: vi.fn(),
  listAuditEvents: vi.fn(),
  decideSalesApproval: vi.fn(),
  approveWorkflowTask: vi.fn(),
  rejectWorkflowTask: vi.fn(),
  assignWorkflowTask: vi.fn(),
  acknowledgeOperationalAlert: vi.fn(),
  approveSubscription: vi.fn(),
  approveSubscriptionChange: vi.fn(),
  rejectSubscriptionChange: vi.fn(),
  approveChange: vi.fn(),
  rejectChange: vi.fn(),
  retryWorkflow: vi.fn(),
  flagExpiredOperationalExceptions: vi.fn(),
  expireTenantExceptions: vi.fn(),
  resolveReconciliationException: vi.fn(),
}));

vi.mock("@/lib/api/edge", () => ({ edgeApi: edgeApiMocks }));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/edge/work",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const platformMock = vi.hoisted(() => ({
  me: { id: "admin-1", email: "a@example.com" },
  permissions: [
    "platform:workflow:read",
    "platform:workflow_task:read",
    "platform:workflow_task:assign",
    "platform:operations:tasks:read",
    "platform:operations:alerts:read",
    "platform:operations:alerts:manage",
    "platform:operations:risks:read",
    "platform:tenant_management:exception:request",
    "platform:sales:governance:manage",
    "audit:read",
  ],
  activeVerticalId: "vert-a",
  chromeMode: "workspace" as const,
  contextSwitchStatus: "idle" as const,
  isContextSwitching: false,
}));

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => platformMock,
}));

function renderHub() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <EdgeWorkHub />
    </QueryClientProvider>,
  );
}

describe("EdgeWorkHub", () => {
  beforeEach(() => {
    Object.values(edgeApiMocks).forEach((fn) => fn.mockReset());
    edgeApiMocks.listWorkflowInstances.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listWorkflowDeadLetters.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listWorkflowSteps.mockResolvedValue({ data: [] });
    edgeApiMocks.listWorkflowHistory.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listWorkflowCheckpoints.mockResolvedValue({ data: [] });
    edgeApiMocks.listWorkflowCompensations.mockResolvedValue({ data: [] });
    edgeApiMocks.listWorkflowTasks.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listOperationalTasks.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listSalesApprovals.mockResolvedValue({ data: { items: [] } });
    edgeApiMocks.listSubscriptionApprovals.mockResolvedValue({ data: [] });
    edgeApiMocks.listChanges.mockResolvedValue({ data: { items: [], total: 0 } });
    edgeApiMocks.listOperationalExceptions.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listTenantExceptions.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listReconciliationExceptions.mockResolvedValue({ data: [] });
    edgeApiMocks.listRecoveryOperations.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listOperationalAlerts.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listNotificationDeliveries.mockResolvedValue({
      data: { items: [], total: 0 },
    });
    edgeApiMocks.listAuditEvents.mockResolvedValue({ data: [] });
  });

  it("renders Work Hub overview with scoped ops + workflow fetches", async () => {
    renderHub();
    expect(await screen.findByTestId("edge-work-hub")).toBeInTheDocument();
    expect(screen.getByTestId("work-overview")).toBeInTheDocument();
    expect(edgeApiMocks.listOperationalTasks).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "vert-a" }),
    );
    expect(edgeApiMocks.listOperationalAlerts).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "vert-a" }),
    );
    expect(edgeApiMocks.listWorkflowInstances).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "vert-a", offset: 0 }),
    );
    expect(edgeApiMocks.listOperationalExceptions).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "vert-a" }),
    );
    expect(edgeApiMocks.listTenantExceptions).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "vert-a" }),
    );
    expect(edgeApiMocks.listSalesApprovals).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "vert-a", status: "PENDING" }),
    );
    expect(edgeApiMocks.listWorkflowTasks).toHaveBeenCalledWith(
      expect.objectContaining({ verticalId: "vert-a" }),
    );
  });
});
