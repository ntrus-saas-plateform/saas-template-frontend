/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  listIamServiceIdentities: vi.fn(),
  createIamServiceIdentity: vi.fn(),
  rotateIamServiceCredential: vi.fn(),
  activateIamServiceIdentity: vi.fn(),
  suspendIamServiceIdentity: vi.fn(),
  revokeIamServiceIdentity: vi.fn(),
  listIamPolicies: vi.fn(),
  upsertIamPolicy: vi.fn(),
  activateIamPolicy: vi.fn(),
}));

vi.mock("@/lib/api/edge", () => ({
  EdgeApiError: class EdgeApiError extends Error {},
  edgeApi: api,
}));

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => ({
    permissions: [
      "platform:administrators:read",
      "iam:service-identities:create",
      "iam:service-identities:manage",
      "platform:workflow:worker",
      "security:policies:read",
      "iam:policies:manage",
    ],
  }),
}));

import { IamPolicyConsole } from "./iam-policy-console";
import { ServiceIdentitiesConsole } from "./service-identities-console";

function renderConsole(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("IAM governance consoles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listIamServiceIdentities.mockResolvedValue({ data: [] });
    api.listIamPolicies.mockResolvedValue({ data: [] });
    api.createIamServiceIdentity.mockResolvedValue({
      data: {
        id: "service-1",
        clientId: "BATCH_WORKER",
        clientSecret: "one-time-test-secret",
      },
    });
    api.upsertIamPolicy.mockResolvedValue({ data: { id: "policy-1" } });
  });

  it("creates service identities with parsed scopes and permission codes", async () => {
    renderConsole(<ServiceIdentitiesConsole />);

    fireEvent.change(screen.getByLabelText("Code"), {
      target: { value: "batch_worker" },
    });
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Batch worker" },
    });
    fireEvent.change(screen.getByLabelText("OAuth scopes (comma-separated)"), {
      target: { value: "jobs:read, jobs:write, jobs:read" },
    });
    fireEvent.change(
      screen.getByLabelText("Permission codes (comma-separated)"),
      { target: { value: "platform:workflow:worker" } },
    );
    fireEvent.change(
      screen.getByLabelText(
        "Allowed workflow handler keys (comma-separated)",
      ),
      { target: { value: "noop:checkpoint" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Create service identity" }),
    );

    await waitFor(() =>
      expect(api.createIamServiceIdentity).toHaveBeenCalledWith(
        expect.objectContaining({
          code: "BATCH_WORKER",
          name: "Batch worker",
          oauthScopes: ["jobs:read", "jobs:write"],
          permissionCodes: ["platform:workflow:worker"],
          resourceScopes: ["noop:checkpoint"],
        }),
      ),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Copy its client secret now",
    );
    expect(screen.getByLabelText("Client secret")).toHaveValue(
      "one-time-test-secret",
    );
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByLabelText("Client secret")).not.toBeInTheDocument();
  });

  it("rejects malformed policy JSON before saving a version", async () => {
    renderConsole(<IamPolicyConsole />);

    expect(screen.getByLabelText("Policy code")).toHaveValue(
      "EDGE_SECURITY_BASELINE",
    );
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Require administrator MFA" },
    });
    fireEvent.change(screen.getByLabelText("Policy document (JSON object)"), {
      target: { value: "[" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save draft version" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Policy document must be valid JSON.",
    );
    expect(api.upsertIamPolicy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Policy document (JSON object)"), {
      target: {
        value: JSON.stringify({
          schemaVersion: 1,
          mfaRequired: true,
          maxSessionAgeMinutes: 480,
          privilegedAccessApprovalRequired: true,
          separationOfDutiesRequired: true,
        }),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save draft version" }));

    await waitFor(() =>
      expect(api.upsertIamPolicy).toHaveBeenCalledWith(
        expect.objectContaining({
          code: "EDGE_SECURITY_BASELINE",
          policyData: {
            schemaVersion: 1,
            mfaRequired: true,
            maxSessionAgeMinutes: 480,
            privilegedAccessApprovalRequired: true,
            separationOfDutiesRequired: true,
          },
        }),
      ),
    );
  });

  it("reports when revoked service credential references still need cleanup", async () => {
    api.listIamServiceIdentities
      .mockResolvedValueOnce({
        data: [{ id: "service-1", code: "BATCH_WORKER", status: "ACTIVE" }],
      })
      .mockResolvedValue({
        data: [{ id: "service-1", code: "BATCH_WORKER", status: "REVOKED" }],
      });
    api.revokeIamServiceIdentity.mockResolvedValue({
      data: { id: "service-1", status: "REVOKED", secretCleanupPending: true },
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);

    renderConsole(<ServiceIdentitiesConsole />);
    fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));

    expect(confirm).toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "one or more old secret references still require cleanup",
    );
    expect(
      await screen.findByRole("button", { name: "Retry secret cleanup" }),
    ).toBeInTheDocument();
    confirm.mockRestore();
  });
});
