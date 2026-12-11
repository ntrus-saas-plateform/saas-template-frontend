import { describe, expect, it } from "vitest";
import {
  buildThemeCss,
  getTheme,
  derivePalette,
  resolveModuleTheme,
  siblingTheme,
  themeFamilies,
  THEMES,
} from "@/lib/themes";

describe("resolveModuleTheme", () => {
  it("returns null for identity and home routes", () => {
    expect(resolveModuleTheme("/")).toBeNull();
    expect(resolveModuleTheme("/identity/organizations")).toBeNull();
    expect(resolveModuleTheme("/identity/users")).toBeNull();
  });
});

describe("theme library", () => {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((offset) => {
      const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return (
      channels[0]! * 0.2126 +
      channels[1]! * 0.7152 +
      channels[2]! * 0.0722
    );
  };
  const contrast = (foreground: string, background: string) => {
    const [high, low] = [luminance(foreground), luminance(background)].sort(
      (a, b) => b - a,
    );
    return (high! + 0.05) / (low! + 0.05);
  };

  it("exposes 38 themes across 19 families", () => {
    expect(THEMES).toHaveLength(38);
    expect(themeFamilies).toHaveLength(19);
    const families = new Set(
      THEMES.map((t) => `${t.family}:${t.mode}`).map((s) => s.replace(/:light|:dark/g, "")),
    );
    expect(families.size).toBe(19);
  });

  it("each family has a light and a dark variant", () => {
    for (const group of themeFamilies) {
      const modes = group.themes.map((t) => t.mode).sort();
      expect(modes).toEqual(["dark", "light"]);
    }
  });

  it("sibling switches mode within the same family", () => {
    expect(siblingTheme("corp-light")).toBe("corp-dark");
    expect(siblingTheme("corp-dark")).toBe("corp-light");
    expect(siblingTheme("tech-light")).toBe("tech-dark");
    expect(siblingTheme("berry-dark")).toBe("berry-light");
    expect(siblingTheme("berry-light")).toBe("berry-dark");
  });

  it("provides the Berry purple-and-blue palette in both modes", () => {
    const themes = [getTheme("berry-light"), getTheme("berry-dark")];
    expect(themes[1]!.colors.primary).toBe("#7E57C2");
    expect(themes[1]!.colors.bgApp).toBe("#151B33");
    expect(themes[0]!.colors.primary).toBe("#673AB7");
    expect(themes[0]!.colors.secondary).toBe("#1565C0");
    for (const theme of themes) {
      expect(
        contrast(theme.colors.onPrimary, theme.colors.primary),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast("#FFFFFF", theme.colors.secondary),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(theme.colors.textMuted, theme.colors.bgSurface),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("getTheme returns the requested palette", () => {
    const theme = getTheme("corp-light");
    expect(theme.colors.primary).toBe("#2563EB");
    expect(theme.colors.bgSurface).toBe("#FFFFFF");
    expect(theme.colors.onPrimary).toBe("#FFFFFF");
  });

  it("derives hover/soft tokens", () => {
    const d = derivePalette(getTheme("corp-light"));
    expect(d.primaryHover).toBe("#2055ca");
    expect(d.successSoft.startsWith("rgba(22, 163, 74,")).toBe(true);
    expect(d.dangerSoft.startsWith("rgba(220, 38, 38,")).toBe(true);
  });

  it("keeps palette secondary distinct from surface muted", () => {
    const theme = getTheme("corp-light");
    const d = derivePalette(theme);
    expect(theme.colors.secondary).toBe("#475569");
    expect(d.surfaceMuted).not.toBe(theme.colors.secondary);
  });

  it("builds an exportable CSS block", () => {
    const css = buildThemeCss(getTheme("mono-dark"));
    expect(css).toContain("/* Minimal Monochrome — Sombre (Minimal) */");
    expect(css).toContain("--radius: 10px;");
    expect(css).toContain("--radius-sm: 6px;");
  });
});