# UX01-DESIGN-PRINCIPLES

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Experience principles

| # | Principle | Implication |
|---|---|---|
| P1 | **Explicit context** | Active workspace is always visible; never silently inferred (UX00-CTX-001). |
| P2 | **Mode honesty** | Global supervision and Workspace management are distinct chrome modes (UX00-NAV-003). |
| P3 | **Single registry** | Navigation, command menu, create actions, and permission gates share one registry (UX00-IA-002). |
| P4 | **SoT respect** | UI never presents a consumer domain as the authority for an owner domain (UX00-03). |
| P5 | **Atomic transitions** | Workspace switch is atomic from the user’s viewpoint until bootstrap confirms (UX00-CTX-003). |
| P6 | **Scoped data** | After switch A→B, no A-scoped rows remain renderable (UX00-CTX-002). |
| P7 | **Least affordance** | Actions and nav items appear only when permission + scope + readiness allow (UX00-PER-001/002). |
| P8 | **Scope + freshness** | Every operational indicator shows scope (global/vertical/tenant) and freshness (UX00-RUN-002). |
| P9 | **No false twins** | Workspace nav must not link to identical global destinations pretending to be scoped (UX00-NAV-001). |
| P10 | **Progressive density** | Desktop = dense ops; mobile preserves essential flows without mere width shrink (UX00-RSP). |
| P11 | **Accessible by default** | Keyboard, focus, skip, contrast are shell requirements — not polish (UX00-A11Y). |
| P12 | **Evidence over decoration** | Status, alerts, and provisioning show evidence links — not orphan lights. |

## Information hierarchy

1. **Mode** (Global | Workspace)  
2. **Vertical identity** (when Workspace)  
3. **Domain** (Customers, Tenants, Subscriptions, …)  
4. **Resource** (entity id)  
5. **Action / evidence**  

## Density & responsiveness

- Prefer operational tables + detail panes on desktop.  
- Collapse chrome before collapsing content.  
- Preserve Create / Switch / Alerts / primary domain browse on mobile.  

## Accessibility baseline

WCAG 2.2 AA intent for shell: skip link, focus trap on drawers/modals, visible focus, `aria-current`, labels for status dots, no information only-by-color.

