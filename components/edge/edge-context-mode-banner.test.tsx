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
        vertical: { id: "v1", displayName: "Pharmacie", code: "PHARM" },
      },
      workspaces: [],
      exitWorkspace,
      isContextSwitching: false,
      permissions: ["workspace:switch"],
    };
    render(<EdgeContextModeBanner domainLabel="Facturation" />);
    expect(screen.getByTestId("edge-context-mode-banner")).toHaveAttribute(
      "data-mode",
      "workspace",
    );
    expect(screen.getByText(/Gestion de l’espace/i)).toBeTruthy();
    expect(screen.getByText(/Pharmacie/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Revenir au global/i })).toBeTruthy();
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
    render(<EdgeContextModeBanner domainLabel="Facturation" />);
    expect(screen.getByTestId("edge-context-mode-banner")).toHaveAttribute(
      "data-mode",
      "global",
    );
    expect(screen.getByText(/Supervision de la plateforme/i)).toBeTruthy();
  });

  it("forceMode=global overrides workspace chrome", () => {
    mockPlatform = {
      chromeMode: "workspace",
      activeVerticalId: "v1",
      activeWorkspace: {
        vertical: { id: "v1", displayName: "Pharmacie" },
      },
      workspaces: [],
      exitWorkspace,
      isContextSwitching: false,
      permissions: ["workspace:switch"],
    };
    render(
      <EdgeContextModeBanner domainLabel="Sécurité de la plateforme" forceMode="global" />,
    );
    expect(screen.getByTestId("edge-context-mode-banner")).toHaveAttribute(
      "data-mode",
      "global",
    );
  });
});
