import { chooseOption } from "@/test/choose-option";
/** @vitest-environment jsdom */
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  RegistryFilters,
  RegistryPagination,
  RegistryStatusBadge,
  RegistryTransitionForm,
} from "./shared";
import { redactSecureConfigRef } from "@/lib/edge/registry";

describe("registry shared UI", () => {
  it("paginates with previous/next and disables at bounds", () => {
    const onOffsetChange = vi.fn();
    const { rerender } = render(
      <RegistryPagination
        offset={0}
        limit={20}
        total={45}
        onOffsetChange={onOffsetChange}
      />,
    );
    expect(screen.getByText("1–20 sur 45")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Page précédente" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Page suivante" }));
    expect(onOffsetChange).toHaveBeenCalledWith(20);

    rerender(
      <RegistryPagination
        offset={40}
        limit={20}
        total={45}
        onOffsetChange={onOffsetChange}
      />,
    );
    expect(screen.getByRole("button", { name: "Page suivante" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Page précédente" }));
    expect(onOffsetChange).toHaveBeenCalledWith(20);
  });

  it("renders search and status filters", () => {
    const onQChange = vi.fn();
    const onStatusChange = vi.fn();
    render(
      <RegistryFilters
        q=""
        status=""
        statusOptions={["DRAFT", "CERTIFIED", "DEPRECATED"]}
        onQChange={onQChange}
        onStatusChange={onStatusChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Rechercher dans le registre"), {
      target: { value: "crm" },
    });
    expect(onQChange).toHaveBeenCalledWith("crm");
    chooseOption("Filtrer par statut", "DEPRECATED");
    expect(onStatusChange).toHaveBeenCalledWith("DEPRECATED");
  });

  it("shows compatibility result badges", () => {
    const { rerender } = render(<RegistryStatusBadge status="COMPATIBLE" />);
    expect(screen.getByText("COMPATIBLE")).toBeTruthy();
    rerender(<RegistryStatusBadge status="INCOMPATIBLE" />);
    expect(screen.getByText("INCOMPATIBLE")).toBeTruthy();
    rerender(<RegistryStatusBadge status="REQUIRES_REVIEW" />);
    expect(screen.getByText("REQUIRES_REVIEW")).toBeTruthy();
  });

  it("supports certification and deprecation transitions with reason gating", () => {
    const onSubmit = vi.fn();
    render(
      <RegistryTransitionForm
        kind="product"
        currentStatus="CERTIFIED"
        toStatus="DEPRECATED"
        reason=""
        onToStatusChange={vi.fn()}
        onReasonChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByLabelText("Statut cible")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Appliquer la transition" }),
    ).toBeDisabled();
    expect(screen.getByPlaceholderText("Motif (obligatoire)")).toBeTruthy();
  });

  it("never exposes raw secureConfigRef values via redaction helper", () => {
    expect(redactSecureConfigRef("vault://secret/prod-db-password")).toBe(
      "•••••••• (réf. présente)",
    );
    expect(redactSecureConfigRef("token=super-secret")).toBe(
      "•••••••• (réf. présente)",
    );
  });
});
