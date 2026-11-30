/** @vitest-environment jsdom */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const exitWorkspace = vi.fn();

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => mockPlatform,
}));

let mockPlatform: Record<string, unknown> = {};

import { EdgeContextModeBanner } from "./edge-context-mode-banner";

describe("EdgeContextModeBanner", () => {
  it("shows workspace framing when active vertical confirmed", () => {
    mockPlatform = {
      chromeMode: "workspace",
      activeVerticalId: "v1",
      activeWorkspace: {
        vertical: { id: "v1", displayName: "Pharmacy", code: "PHARM" },
      },
      workspaces: [],
      exitWorkspace,
      isContextSwitching: false,
      permissions: ["workspace:switch"],
    };
    render(<EdgeContextModeBanner domainLabel="Billing" />);
    expect(screen.getByTestId("edge-context-mode-banner")).toHaveAttribute(
      "data-mode",
      "workspace",
    );
    expect(screen.getByText(/Workspace management/i)).toBeTruthy();
    expect(screen.getByText(/Pharmacy/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Exit to Global/i })).toBeTruthy();
  });

  it("shows platform supervision when global", () => {
    mockPlatform = {
      chromeMode: "global",
      activeVerticalId: null,
      activeWorkspace: null,
      workspaces: [],
      exitWorkspace,
      isContextSwitching: false,
      permissions: [],
    };
    render(<EdgeContextModeBanner domainLabel="Billing" />);
    expect(screen.getByTestId("edge-context-mode-banner")).toHaveAttribute(
      "data-mode",
      "global",
    );
    expect(screen.getByText(/Platform supervision/i)).toBeTruthy();
  });

  it("forceMode=global overrides workspace chrome", () => {
    mockPlatform = {
      chromeMode: "workspace",
      activeVerticalId: "v1",
      activeWorkspace: {
        vertical: { id: "v1", displayName: "Pharmacy" },
      },
      workspaces: [],
      exitWorkspace,
      isContextSwitching: false,
      permissions: ["workspace:switch"],
    };
    render(
      <EdgeContextModeBanner domainLabel="Platform security" forceMode="global" />,
    );
    expect(screen.getByTestId("edge-context-mode-banner")).toHaveAttribute(
      "data-mode",
      "global",
    );
  });
});
