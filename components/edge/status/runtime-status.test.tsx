/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const getRuntimeStatus = vi.fn();

vi.mock("@/lib/api/edge", () => ({
  edgeApi: {
    getRuntimeStatus: (...args: unknown[]) => getRuntimeStatus(...args),
  },
}));

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => ({
    permissions: ["workspace:read"],
  }),
}));

import { BusinessBackendStatusChip, RuntimeStatusDot } from "./runtime-status";

const CHECKED_AT = "2026-11-20T12:00:00.000Z";

const UP_REPORT = {
  businessBackend: {
    configured: true,
    url: "http://127.0.0.1:3100",
    reachable: true,
    status: "UP" as const,
    httpStatus: 200,
    latencyMs: 12,
    detail: null,
    checkedAt: CHECKED_AT,
  },
  verticals: [
    {
      id: "v1",
      code: "PHARMACY",
      displayName: "Pharmacie",
      lifecycleStatus: "ACTIVE",
      reachable: true,
      state: "ACTIVE",
      detail: null,
      tenantRef: "tenant-1",
      latencyMs: 8,
      checkedAt: CHECKED_AT,
    },
    {
      id: "v2",
      code: "EDGE_HOTELS",
      displayName: "Okapi Hotels",
      lifecycleStatus: "CONFIGURING",
      reachable: false,
      state: "NO_RUNTIME",
      detail: "Aucun runtime BB provisionné pour cette verticale",
      tenantRef: null,
      latencyMs: null,
      checkedAt: CHECKED_AT,
    },
  ],
  checkedAt: CHECKED_AT,
};

function renderWith(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

function dotClass(container: HTMLElement): string {
  const dot = container.querySelector(".alert-dot, .bg-\\[var\\(--text-muted\\)\\]");
  return dot?.className ?? "";
}

beforeEach(() => {
  getRuntimeStatus.mockReset();
});

describe("runtime status lights", () => {
  it("shows a green blinking light when the business backend is UP", async () => {
    getRuntimeStatus.mockResolvedValue(UP_REPORT);
    const { container } = renderWith(<BusinessBackendStatusChip />);

    expect(await screen.findByText("BB UP")).toBeTruthy();
    const cls = dotClass(container);
    expect(cls).toContain("bg-[var(--success)]");
    expect(cls).toContain("alert-dot");
    expect(container.textContent).not.toContain("http://127.0.0.1:3100");
    expect(container.querySelector("[title]")?.getAttribute("title") ?? "").not.toContain(
      "http://127.0.0.1:3100",
    );
  });

  it("shows a red blinking light when the business backend is DOWN", async () => {
    getRuntimeStatus.mockResolvedValue({
      ...UP_REPORT,
      businessBackend: {
        ...UP_REPORT.businessBackend,
        reachable: false,
        status: "DOWN" as const,
        httpStatus: null,
        detail: "connect ECONNREFUSED 127.0.0.1:3100",
      },
    });
    const { container } = renderWith(<BusinessBackendStatusChip />);

    expect(await screen.findByText("BB DOWN")).toBeTruthy();
    const cls = dotClass(container);
    expect(cls).toContain("bg-[var(--danger)]");
    expect(cls).toContain("alert-dot");
  });

  it("lights a vertical green when its BB runtime answers 200", async () => {
    getRuntimeStatus.mockResolvedValue(UP_REPORT);
    const { container } = renderWith(
      <RuntimeStatusDot verticalId="v1" showLabel />,
    );

    expect(await screen.findByText("UP")).toBeTruthy();
    const cls = dotClass(container);
    expect(cls).toContain("bg-[var(--success)]");
    expect(cls).toContain("alert-dot");
  });

  it("lights a vertical red when it has no provisioned BB runtime", async () => {
    getRuntimeStatus.mockResolvedValue(UP_REPORT);
    const { container } = renderWith(
      <RuntimeStatusDot verticalId="v2" showLabel />,
    );

    expect(await screen.findByText("NO_RUNTIME")).toBeTruthy();
    const cls = dotClass(container);
    expect(cls).toContain("bg-[var(--danger)]");
  });

  it("stays neutral when the status report cannot be fetched", async () => {
    getRuntimeStatus.mockRejectedValue(new Error("boom"));
    const { container } = renderWith(<BusinessBackendStatusChip />);

    expect(await screen.findByText("BB N/A")).toBeTruthy();
    const cls = dotClass(container);
    expect(cls).toContain("bg-[var(--text-muted)]");
    expect(cls).not.toContain("alert-dot");
  });

  it("shows a neutral dot for a vertical missing from the report", async () => {
    getRuntimeStatus.mockResolvedValue(UP_REPORT);
    const { container } = renderWith(
      <RuntimeStatusDot verticalId="unknown-vertical" />,
    );

    await vi.waitFor(() => {
      expect(container.querySelector(".bg-\\[var\\(--text-muted\\)\\]")).toBeTruthy();
    });
  });
});
