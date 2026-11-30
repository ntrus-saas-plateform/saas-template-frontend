# UX-02 — Design System Architecture

## Layers

1. **Primitive** — Atlas palettes in `lib/themes.ts` (18 families × light/dark).
2. **Semantic** — CSS variables on `:root` / `applyTheme()` (`app/globals.css`, `providers/module-theme-provider.tsx`).
3. **Component** — UI primitives under `components/ui/*` consume semantic tokens only.
4. **Patterns** — Page header, empty/error states, filter bar, data table, key/value, status.
5. **Application** — Edge shell + domain modules compose patterns; no per-vertical DS.

## Theme runtime

- `ModuleThemeProvider.applyTheme(id)` writes semantic CSS vars + `data-theme` + `.dark`.
- Preferences persist `edge.atlasTheme`, density, reduced motion.
- Dark themes use deliberate elevated surfaces and stronger shadows (not inverted light).

## Density

- `html[data-density=comfortable|compact]` adjusts control/row heights and gutters.

## Governance

- Prefer `var(--*)` tokens over hardcoded hex in app UI.
- Operational status via `lib/design-system/status` — never paint unknown as healthy.
- Money via `formatMoney` / `MoneyValue` — currency required, missing → `—`.
