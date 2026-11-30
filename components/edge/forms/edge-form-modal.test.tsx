/** @vitest-environment jsdom */
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { EdgeFormModal } from "./edge-form-modal";

function SingleStageHarness({
  onSubmit,
  submitting = false,
  error,
}: {
  onSubmit: () => void;
  submitting?: boolean;
  error?: string | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Ouvrir
      </button>
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Créer une ressource"
        onSubmit={onSubmit}
        submitting={submitting}
        submitLabel="Créer"
        error={error}
        testId="single-form"
      >
        <label>
          Nom
          <input name="name" required defaultValue="" />
        </label>
      </EdgeFormModal>
    </div>
  );
}

function WizardHarness({
  onSubmit,
  validateStep,
}: {
  onSubmit: () => void;
  validateStep?: (index: number) => true | string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Ouvrir wizard
      </button>
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Assistant multi-étapes"
        onSubmit={onSubmit}
        validateStep={validateStep}
        submitLabel="Terminer"
        steps={[
          { id: "identity", label: "Identité", content: <p>Étape identité</p> },
          { id: "options", label: "Options", content: <p>Étape options</p> },
          { id: "review", label: "Récapitulatif", content: <p>Étape récap</p> },
        ]}
      />
    </div>
  );
}

describe("EdgeFormModal", () => {
  it("ouvre, soumet puis ferme le formulaire mono-étape", () => {
    const onSubmit = vi.fn();
    render(<SingleStageHarness onSubmit={onSubmit} />);

    // Fermé au rendu : aucun champ visible.
    expect(screen.queryByTestId("single-form")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Ouvrir" }));
    expect(screen.getByTestId("single-form")).toBeInTheDocument();

    fireEvent.submit(screen.getByTestId("single-form"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("affiche l'erreur de soumission", () => {
    render(
      <SingleStageHarness onSubmit={vi.fn()} error="Échec de création" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Échec de création");
  });

  it("navigue entre les étapes du wizard et soumet à la dernière", () => {
    const onSubmit = vi.fn();
    render(<WizardHarness onSubmit={onSubmit} />);
    const open = screen.getByRole("button", { name: "Ouvrir wizard" });

    fireEvent.click(open);
    expect(screen.getByText("Étape identité")).toBeInTheDocument();
    expect(screen.getByText("Étape 1 / 3")).toBeInTheDocument();
    // Pas de Précédent sur la première étape.
    expect(
      screen.queryByRole("button", { name: "Précédent" }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expect(screen.getByText("Étape options")).toBeInTheDocument();
    expect(screen.getByText("Étape 2 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Précédent" }));
    expect(screen.getByText("Étape identité")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expect(screen.getByText("Étape récap")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Terminer" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("bloque l'avancement quand validateStep renvoie un message", () => {
    const onSubmit = vi.fn();
    const validateStep = vi.fn((index: number) =>
      index === 0 ? true : "Champ requis manquant",
    );
    render(<WizardHarness onSubmit={onSubmit} validateStep={validateStep} />);

    fireEvent.click(screen.getByRole("button", { name: "Ouvrir wizard" }));
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    // validateStep(0) autorise l'avancement.
    expect(screen.getByText("Étape options")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    // validateStep(1) bloque avec le message.
    expect(validateStep).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Champ requis manquant",
    );
    expect(screen.getByText("Étape options")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
