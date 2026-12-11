/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  listIndustrySectors: vi.fn(),
  listProfileCatalog: vi.fn(),
  getVerticalClassification: vi.fn(),
  setVerticalClassification: vi.fn(),
}));

vi.mock("@/lib/api/edge", () => ({
  EdgeApiError: class EdgeApiError extends Error {},
  edgeApi: api,
}));

vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => ({
    permissions: ["platform:verticals:update"],
  }),
}));

vi.mock("@/providers/preferences-provider", () => ({
  usePreferences: () => ({ locale: "en" }),
}));

import { VerticalClassificationEditor } from "./vertical-classification-editor";

function renderEditor(ui: ReactNode) {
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

describe("VerticalClassificationEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listIndustrySectors.mockResolvedValue({
      data: [
        {
          id: "sector-health",
          code: "HEALTH",
          name: "Healthcare",
          status: "ACTIVE",
          version: 1,
        },
      ],
    });
    api.listProfileCatalog.mockResolvedValue({
      data: [
        {
          id: "profile-clinic",
          code: "CLINIC",
          name: "Clinic",
          status: "ACTIVE",
          needsReview: false,
          sectorIds: ["sector-health"],
          verticalCount: 0,
          version: 1,
        },
      ],
    });
    api.getVerticalClassification.mockResolvedValue({
      data: { verticalId: "vertical-1", sectors: [], profiles: [] },
    });
    api.setVerticalClassification.mockImplementation(
      async (_verticalId, classification) => ({ data: classification }),
    );
  });

  it("marks the first sector and profile primary and saves both assignments", async () => {
    renderEditor(<VerticalClassificationEditor verticalId="vertical-1" />);

    const checkboxes = await screen.findAllByRole("checkbox");
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);

    const primaryChoices = screen.getAllByRole("radio");
    expect(primaryChoices).toHaveLength(2);
    expect(primaryChoices[0]).toBeChecked();
    expect(primaryChoices[1]).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Save classification" }));

    await waitFor(() => {
      expect(api.setVerticalClassification).toHaveBeenCalledWith("vertical-1", {
        sectors: [{ sectorId: "sector-health", isPrimary: true }],
        profiles: [{ profileId: "profile-clinic", isPrimary: true }],
      });
    });
  });

  it("preserves existing classifications when adding another sector", async () => {
      api.listIndustrySectors.mockResolvedValue({
        data: [
          {
            id: "sector-health",
            code: "HEALTH",
            name: "Healthcare",
            status: "ACTIVE",
            version: 1,
          },
          {
            id: "sector-retail",
            code: "RETAIL",
            name: "Retail",
            status: "ACTIVE",
            version: 1,
          },
        ],
      });
      api.getVerticalClassification.mockResolvedValue({
        data: {
          verticalId: "vertical-1",
          sectors: [
            {
              sectorId: "sector-health",
              isPrimary: true,
              needsReview: false,
            },
          ],
          profiles: [],
        },
      });
      renderEditor(<VerticalClassificationEditor verticalId="vertical-1" />);

      const checkboxes = await screen.findAllByRole("checkbox");
      fireEvent.click(checkboxes[1]);
      fireEvent.click(screen.getByRole("button", { name: "Save classification" }));

      await waitFor(() => {
        expect(api.setVerticalClassification).toHaveBeenCalledWith("vertical-1", {
          sectors: [
            { sectorId: "sector-health", isPrimary: true },
            { sectorId: "sector-retail", isPrimary: false },
          ],
          profiles: [],
      });
    });
  });
});
