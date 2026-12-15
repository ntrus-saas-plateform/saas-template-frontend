/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  listEdgeRoles: vi.fn(),
  listEdgePermissionsCatalog: vi.fn(),
  createEdgeRole: vi.fn(),
  updateEdgeRole: vi.fn(),
  deleteEdgeRole: vi.fn(),
}));

vi.mock("@/lib/api/edge", () => ({
  EdgeApiError: class EdgeApiError extends Error {},
  edgeApi: api,
}));

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => ({
    permissions: [
      "authorization:roles:create",
      "authorization:roles:update",
      "authorization:roles:delete",
      "platform:overview:read",
      "platform:verticals:read",
    ],
  }),
}));

import { EdgeRoleStudio } from "./edge-role-studio";

const customRole = {
  id: "custom-role",
  code: "SUPPORT_ANALYST",
  name: "Support analyst",
  description: null,
  scope: "GLOBAL" as const,
  isSystem: false,
  isActive: true,
  version: 3,
  permissionCodes: ["platform:overview:read"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const systemRole = {
  ...customRole,
  id: "system-role",
  code: "EDGE_PLATFORM_SUPER_ADMIN",
  name: "Edge Platform Super Admin",
  isSystem: true,
};

let currentRoles = [customRole, systemRole];

function renderStudio() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <EdgeRoleStudio />
    </QueryClientProvider>,
  );
}

describe("EdgeRoleStudio", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentRoles = [customRole, systemRole];
    api.listEdgeRoles.mockImplementation(async () => ({ data: currentRoles }));
    api.listEdgePermissionsCatalog.mockResolvedValue({
      data: [
        {
          id: "permission-overview",
          code: "platform:overview:read",
          description: "Read the platform overview",
          scope: "GLOBAL",
        },
        {
          id: "permission-verticals",
          code: "platform:verticals:read",
          description: "List and read verticals",
          scope: "GLOBAL",
        },
        {
          id: "permission-platform-manage",
          code: "platform:internal:manage",
          description: "Manage internal platform settings",
          scope: "GLOBAL",
        },
      ],
    });
  });

  it("shows CRUD and status controls for custom roles, but protects system roles", async () => {
    renderStudio();

    expect(await screen.findByRole("button", { name: "Créer le rôle" })).toBeEnabled();
    expect(
      screen.getAllByRole("button", { name: "Modifier Support analyst" }).every((button) => !button.hasAttribute("disabled")),
    ).toBe(true);
    expect(
      screen.getAllByRole("switch", { name: "Désactiver Support analyst" }).every((control) => !control.hasAttribute("disabled")),
    ).toBe(true);
    expect(
      screen.getAllByRole("button", { name: /^(Voir|Modifier|Supprimer) Support analyst$/ }).every(
        (button) => button.textContent === "",
      ),
    ).toBe(true);
    expect(
      screen.getAllByRole("button", { name: "Supprimer Support analyst" }).every((button) => !button.hasAttribute("disabled")),
    ).toBe(true);

    expect(
      screen.getAllByRole("button", { name: "Modifier Edge Platform Super Admin" }).every((button) => button.hasAttribute("disabled")),
    ).toBe(true);
    expect(
      screen.getAllByRole("switch", { name: "Désactiver Edge Platform Super Admin" }).every((control) => control.hasAttribute("disabled")),
    ).toBe(true);
    expect(
      screen.getAllByRole("button", { name: "Supprimer Edge Platform Super Admin" }).every((button) => button.hasAttribute("disabled")),
    ).toBe(true);
  });

  it("deactivates a custom role using optimistic-version protection", async () => {
    api.updateEdgeRole.mockImplementation(
      async (_id: string, input: { expectedVersion: number; isActive?: boolean }) => {
        const updatedRole = { ...customRole, isActive: input.isActive ?? true };
        currentRoles = [updatedRole, systemRole];
        return { data: updatedRole };
      },
    );

    renderStudio();
    fireEvent.click((await screen.findAllByRole("switch", { name: "Désactiver Support analyst" }))[0]);

    await waitFor(() => {
      expect(api.updateEdgeRole).toHaveBeenCalledWith("custom-role", {
        expectedVersion: 3,
        isActive: false,
      });
    });
    expect(
      (await screen.findAllByRole("switch", { name: "Activer Support analyst" })).every((control) => !control.hasAttribute("disabled")),
    ).toBe(true);
  });

  it("bulk-deactivates selected custom roles and clears selection after success", async () => {
    api.updateEdgeRole.mockImplementation(
      async (_id: string, input: { expectedVersion: number; isActive?: boolean }) => {
        const updatedRole = { ...customRole, isActive: input.isActive ?? true };
        currentRoles = [updatedRole, systemRole];
        return { data: updatedRole };
      },
    );

    renderStudio();
    fireEvent.click((await screen.findAllByRole("checkbox", { name: "Sélectionner custom-role" }))[0]);
    fireEvent.click(screen.getByRole("button", { name: "Désactiver" }));

    await waitFor(() => {
      expect(api.updateEdgeRole).toHaveBeenCalledWith("custom-role", {
        expectedVersion: 3,
        isActive: false,
      });
    });
    expect(await screen.findAllByRole("switch", { name: "Activer Support analyst" })).toHaveLength(2);
    await waitFor(() => {
      expect(screen.queryByRole("toolbar", { name: "Actions groupées" })).not.toBeInTheDocument();
    });
  });

  it("confirms bulk deletion of selected custom roles only", async () => {
    renderStudio();
    fireEvent.click((await screen.findAllByRole("checkbox", { name: "Sélectionner custom-role" }))[0]);
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));

    expect(await screen.findByRole("dialog", { name: "Supprimer le rôle personnalisé ?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer le rôle" }));

    await waitFor(() => {
      expect(api.deleteEdgeRole).toHaveBeenCalledWith("custom-role");
    });
    expect(api.deleteEdgeRole).not.toHaveBeenCalledWith("system-role");
  });

  it("uses themed role filters and applies their selections", async () => {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
    renderStudio();

    fireEvent.click(await screen.findByRole("button", { name: "Filtrer par type de rôle" }));
    fireEvent.click(await screen.findByRole("option", { name: "Personnalisé" }));

    expect(await screen.findByText("Affichage de 1 sur 2. Les rôles système sont protégés.")).toBeInTheDocument();
    expect(screen.getAllByText("Support analyst").length).toBeGreaterThan(0);
    expect(screen.queryByText("Edge Platform Super Admin")).not.toBeInTheDocument();
  });

  it("opens custom-role creation in a modal", async () => {
    renderStudio();
    fireEvent.click(await screen.findByRole("button", { name: "Créer le rôle" }));

    expect(await screen.findByRole("dialog", { name: "Créer un rôle personnalisé" })).toBeInTheDocument();
  });

  it("adds and removes every assignable permission in a module as a group", async () => {
    renderStudio();
    fireEvent.click(await screen.findByRole("button", { name: "Créer le rôle" }));

    const permissionLabel = screen.getByText("Read the platform overview");
    const permissionCode = screen.getByText("platform:overview:read");
    expect(
      permissionLabel.compareDocumentPosition(permissionCode) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const selectAll = await screen.findByRole("checkbox", {
      name: "Tout sélectionner les permissions platform",
    });
    expect(selectAll).not.toBeChecked();
    fireEvent.click(selectAll);

    expect(selectAll).toBeChecked();
    expect(screen.getByText("2 sélectionnées · seules les permissions que vous détenez sont attribuables")).toBeInTheDocument();
    expect(screen.queryByText("platform:internal:manage")).not.toBeInTheDocument();

    fireEvent.click(selectAll);
    expect(selectAll).not.toBeChecked();
    expect(screen.getByText("0 sélectionnées · seules les permissions que vous détenez sont attribuables")).toBeInTheDocument();
  });

  it("groups assigned role permissions by module in role details", async () => {
    renderStudio();
    fireEvent.click((await screen.findAllByRole("button", { name: "Voir Support analyst" }))[0]);

    const dialog = await screen.findByRole("dialog", { name: "Support analyst" });
    expect(dialog).toHaveTextContent("Permissions attribuées");
    expect(dialog).toHaveTextContent("platform");
    expect(dialog).toHaveTextContent("Read the platform overview");
    const details = within(dialog);
    expect(
      details.getByText("Read the platform overview").compareDocumentPosition(
        details.getByText("platform:overview:read"),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
