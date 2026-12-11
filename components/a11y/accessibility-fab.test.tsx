/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const applyAtlasTheme = vi.fn();
const setActiveTheme = vi.fn();
const setDensity = vi.fn();
const fabPosition = { edge: "right" as const, y: -1 };
let optionalA11y: Record<string, unknown> | null = {
  fabPosition,
  setFabPosition: vi.fn(),
  textScale: "normal",
  highContrast: false,
  dyslexiaMode: false,
  largeCursor: false,
  underlineLinks: false,
  reducedMotion: false,
  setTextScale: vi.fn(),
  setHighContrast: vi.fn(),
  setDyslexiaMode: vi.fn(),
  setLargeCursor: vi.fn(),
  setUnderlineLinks: vi.fn(),
  setReducedMotion: vi.fn(),
  applyAtlasTheme,
  reset: vi.fn(),
};

vi.mock("@/providers/a11y-provider", () => ({
  DEFAULT_FAB_POSITION: { edge: "right", y: -1 },
  useOptionalA11y: () => optionalA11y,
}));

vi.mock("@/providers/module-theme-provider", () => ({
  useModuleTheme: () => ({
    activeTheme: "berry-dark",
    isDarkMode: true,
    setActiveTheme,
  }),
}));

vi.mock("@/providers/preferences-provider", () => ({
  usePreferences: () => ({
    locale: "en",
    density: "comfortable",
    setDensity,
  }),
}));

vi.mock("@/components/ui/form", () => ({
  Select: ({
    children,
    ...props
  }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
    <select {...props}>{children}</select>
  ),
}));

import { AccessibilityFab } from "./accessibility-fab";

describe("AccessibilityFab live customization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    optionalA11y = {
      fabPosition,
      setFabPosition: vi.fn(),
      textScale: "normal",
      highContrast: false,
      dyslexiaMode: false,
      largeCursor: false,
      underlineLinks: false,
      reducedMotion: false,
      setTextScale: vi.fn(),
      setHighContrast: vi.fn(),
      setDyslexiaMode: vi.fn(),
      setLargeCursor: vi.fn(),
      setUnderlineLinks: vi.fn(),
      setReducedMotion: vi.fn(),
      applyAtlasTheme,
      reset: vi.fn(),
    };
  });

  it("applies palette and density choices immediately", async () => {
    render(<AccessibilityFab />);
    const trigger = await screen.findByRole("button", {
      name: "Customize appearance and accessibility",
    });

    fireEvent.keyDown(trigger, { key: "Enter" });

    const dialog = await screen.findByRole("dialog");
    expect(screen.getByRole("heading", { name: "Customize" })).toBeVisible();

    fireEvent.change(screen.getByLabelText("Color palette"), {
      target: { value: "Corporate & Professionnel" },
    });
    expect(applyAtlasTheme).toHaveBeenCalledWith("corp-dark");

    fireEvent.click(screen.getByRole("button", { name: "Compact" }));
    expect(setDensity).toHaveBeenCalledWith("compact");

    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("supports live appearance customization without the shell accessibility provider", async () => {
    optionalA11y = null;
    render(<AccessibilityFab appearanceOnly />);
    const trigger = await screen.findByRole("button", {
      name: "Customize appearance",
    });

    fireEvent.keyDown(trigger, { key: "Enter" });
    await screen.findByRole("dialog");

    fireEvent.change(screen.getByLabelText("Color palette"), {
      target: { value: "Corporate & Professionnel" },
    });
    expect(setActiveTheme).toHaveBeenCalledWith("corp-dark");
    expect(
      screen.queryByRole("heading", { name: "Display" }),
    ).not.toBeInTheDocument();
  });
});
