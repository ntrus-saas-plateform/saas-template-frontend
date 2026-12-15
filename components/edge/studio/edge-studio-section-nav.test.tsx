/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { EdgeStudioSectionNav } from "./edge-studio-section-nav";

describe("EdgeStudioSectionNav", () => {
  it("renders deep links in the sidebar and marks the active section", () => {
    render(
      <EdgeStudioSectionNav
        groups={[
          {
            title: "Santé du service",
            items: [
              { id: "services", label: "Services" },
              { id: "alerts", label: "Alertes" },
            ],
          },
        ]}
        value="alerts"
        pathname="/edge/operations"
        searchParams={new URLSearchParams("filter=open")}
      />,
    );

    const navigation = screen.getByTestId("edge-studio-section-nav");
    const alertsLink = within(navigation).getByRole("link", { name: "Alertes" });

    expect(alertsLink).toHaveAttribute("href", "/edge/operations?filter=open&section=alerts");
    expect(alertsLink).toHaveAttribute("aria-current", "page");
    expect(alertsLink.querySelector("svg")).toBeInTheDocument();
    expect(
      within(navigation).getByRole("link", { name: "Services" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("omits a section heading when it would repeat its only link", () => {
    render(
      <EdgeStudioSectionNav
        groups={[
          {
            title: "Vue d’ensemble",
            items: [{ id: "overview", label: "Vue d’ensemble" }],
          },
        ]}
        value="overview"
        pathname="/edge/operations"
        searchParams={new URLSearchParams()}
      />,
    );

    const navigation = screen.getByTestId("edge-studio-section-nav");

    expect(within(navigation).getAllByText("Vue d’ensemble")).toHaveLength(1);
    expect(within(navigation).getByRole("link", { name: "Vue d’ensemble" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
