"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { usePreferences } from "@/providers/preferences-provider";
import {
  derivePalette,
  getTheme,
  isThemeKnown,
  LEGACY_MODULE_TO_THEME,
  mix,
  resolveModuleTheme,
  siblingTheme,
  type AtlasThemeId,
} from "@/lib/themes";

function mixTowardBlack(hex: string, amt: number) {
  return mix(hex, "#000000", amt);
}

function hexSoft(hex: string, alpha: number) {
  const raw = hex.replace("#", "");
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : raw;
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) {
    return `color-mix(in srgb, ${hex} ${Math.round(alpha * 100)}%, transparent)`;
  }
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type ModuleThemeContextValue = {
  activeTheme: AtlasThemeId;
  setActiveTheme: (id: AtlasThemeId) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
};

const ModuleThemeContext = createContext<ModuleThemeContextValue | undefined>(
  undefined,
);

const LEGACY_MODULE_KEY = "edge.moduleTheme.active";
const LEGACY_DARK_KEY = "edge.moduleTheme.dark";

export function applyTheme(themeId: AtlasThemeId) {
  const theme = getTheme(themeId);
  const root = document.documentElement;
  root.classList.toggle("dark", theme.mode === "dark");
  root.setAttribute("data-theme", theme.mode);

  const c = theme.colors;
  const d = derivePalette(theme);
  const dark = theme.mode === "dark";
  const berry = theme.family === "Berry";
  const elevated = dark
    ? mix(c.bgSurface, c.textPrimary, 0.08)
    : c.bgSurface;
  const borderSubtle = mix(c.border, c.bgSurface, dark ? 0.35 : 0.55);
  const textDisabled = mix(c.textMuted, c.bgSurface, dark ? 0.25 : 0.2);
  const elev1 = dark
    ? "0 2px 10px rgba(0, 0, 0, 0.45)"
    : "0 2px 8px rgba(0, 0, 0, 0.08)";
  const elev2 = dark
    ? "0 12px 32px rgba(0, 0, 0, 0.55)"
    : "0 8px 24px rgba(0, 0, 0, 0.16)";
  const vars: Record<string, string> = {
    "--primary": c.primary,
    "--primary-hover": d.primaryHover,
    "--primary-active": mixTowardBlack(c.primary, 0.18),
    "--on-primary": c.onPrimary,
    "--secondary": c.secondary,
    "--on-secondary": "#ffffff",
    "--accent": c.accent,
    "--on-accent": c.onPrimary,
    "--success": c.success,
    "--warning": c.warning,
    "--danger": c.danger,
    "--info": c.info,
    "--success-soft": d.successSoft,
    "--warning-soft": d.warningSoft,
    "--danger-soft": d.dangerSoft,
    "--info-soft": d.infoSoft,
    "--primary-soft": d.primarySoft,
    "--bg-app": c.bgApp,
    "--bg-canvas": c.bgApp,
    "--bg-surface": c.bgSurface,
    "--bg-elevated": elevated,
    "--bg-inverse": c.textPrimary,
    "--text-primary": c.textPrimary,
    "--text-secondary": c.textSecondary,
    "--text-muted": c.textMuted,
    "--text-disabled": textDisabled,
    "--text-inverse": c.bgApp,
    "--text-link": c.primary,
    "--border": c.border,
    "--border-subtle": borderSubtle,
    "--border-strong": c.borderStrong,
    "--border-interactive": c.primary,
    "--border-focus": c.primary,
    "--status-healthy": c.success,
    "--status-degraded": c.warning,
    "--status-unavailable": c.danger,
    "--status-unknown": c.textMuted,
    "--status-pending": c.info,
    "--status-in-progress": c.primary,
    "--status-completed": c.success,
    "--status-failed": c.danger,
    "--status-cancelled": c.textSecondary,
    "--status-healthy-soft": d.successSoft,
    "--status-degraded-soft": d.warningSoft,
    "--status-unavailable-soft": d.dangerSoft,
    "--status-unknown-soft": hexSoft(c.textMuted, 0.18),
    "--status-pending-soft": d.infoSoft,
    "--status-in-progress-soft": d.primarySoft,
    "--radius": berry ? "12px" : "10px",
    "--radius-sm": berry ? "8px" : "6px",
    "--radius-md": berry ? "12px" : "10px",
    "--radius-lg": berry ? "16px" : "14px",
    "--elevation-1-shadow": elev1,
    "--elevation-2-shadow": elev2,
    "--shadow-sm": elev1,
    "--shadow-md": elev2,
    "--overlay": dark ? "rgba(0, 0, 0, 0.55)" : "rgba(0, 0, 0, 0.4)",

    "--background": c.bgApp,
    "--surface": c.bgSurface,
    "--surface-elevated": elevated,
    "--surface-muted": d.surfaceMuted,
    "--card": c.bgSurface,
    "--foreground": c.textPrimary,
    "--primary-foreground": c.onPrimary,
    "--secondary-foreground": "#ffffff",
    "--accent-foreground": c.onPrimary,
    "--muted-foreground": c.textMuted,
    "--ring": c.primary,
    "--focus-ring-color": c.primary,
    "--interactive-primary": c.primary,
    "--interactive-secondary": c.secondary,
    "--neutral": c.textMuted,
  };

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
}

export function ModuleThemeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const prefs = usePreferences();
  const [legacyTheme, setLegacyTheme] = useState<AtlasThemeId | null>(null);
  const activeTheme = prefs.atlasTheme;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const legacyModule = localStorage.getItem(LEGACY_MODULE_KEY);
    const legacyDark = localStorage.getItem(LEGACY_DARK_KEY) === "1";
    const base = legacyModule ? LEGACY_MODULE_TO_THEME[legacyModule] : undefined;
    if (base) setLegacyTheme(legacyDark ? siblingTheme(base) : base);
  }, []);

  // Migrate legacy module-theme storage once, while keeping later choices global.
  useEffect(() => {
    if (legacyTheme && prefs.atlasTheme === "corp-light") {
      prefs.setAtlasTheme(legacyTheme);
    }
  }, [legacyTheme, prefs]);

  // Route mappings remain available as a reference, but never overwrite a user choice.
  void pathname;
  void resolveModuleTheme;

  useEffect(() => {
    applyTheme(activeTheme);
  }, [activeTheme]);

  const setActiveTheme = useCallback((id: AtlasThemeId) => {
    prefs.setAtlasTheme(id);
  }, [prefs]);

  const toggleDarkMode = useCallback(() => {
    prefs.setAtlasTheme(siblingTheme(prefs.atlasTheme));
  }, [prefs]);

  const value = useMemo<ModuleThemeContextValue>(() => {
    const theme = getTheme(activeTheme);
    return {
      activeTheme,
      setActiveTheme,
      isDarkMode: theme.mode === "dark",
      toggleDarkMode,
    };
  }, [activeTheme, setActiveTheme, toggleDarkMode]);

  return (
    <ModuleThemeContext.Provider value={value}>
      {children}
    </ModuleThemeContext.Provider>
  );
}

export function useModuleTheme() {
  const context = useContext(ModuleThemeContext);
  if (!context) {
    throw new Error("useModuleTheme must be used inside ModuleThemeProvider");
  }
  return context;
}