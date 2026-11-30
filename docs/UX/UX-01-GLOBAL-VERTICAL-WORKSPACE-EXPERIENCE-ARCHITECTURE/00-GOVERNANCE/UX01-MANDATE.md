# UX01-MANDATE — Design Mandate

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Mission

Define the **target functional and experience architecture** for Okapi Edge Global Console and Vertical Workspace so frontend, backend, design, and platform teams share one coherent model.

## In scope

- Experience strategy and interaction model  
- Global Console information architecture  
- Vertical Workspace information architecture  
- Navigation, route registry, shell chrome contracts  
- Workspace context, switching, cache isolation, recovery  
- Command / action model and cross-domain workflows  
- Operational semantics, alerts, incidents  
- Responsive shell and accessibility requirements  
- Validation mapping to UX-00 findings  
- UX-02 readiness assessment  

## Out of scope

- Application code, components, styles  
- New App Router pages or URL migrations (specified only)  
- New BFF/API endpoints (dependencies listed only)  
- Visual design system tokens / Figma production  
- UX-02 implementation planning as execution  

## Inputs that must not be ignored

| ID | Severity | Title | UX-01 treatment |
|---|---|---|---|
| UX00-CTX-001 | P0 | Silent workspaces[0] fallback | Context model forbids inferred active vertical |
| UX00-CTX-002 | P0 | Incomplete cache isolation | Cache isolation contract |
| UX00-RUN-001 | P0 | BB URL in runtime UI | Operational + security redaction rules |
| UX00-CTX-003 | P1 | Non-atomic switch / silent errors | State machine + Action Center |
| UX00-CTX-004 | P1 | No route compatibility on switch | Route compatibility matrix |
| UX00-NAV-001 | P1 | Commercial/Security false twins | Global vs Workspace ownership |
| UX00-NAV-002 | P1 | Active-state collisions | Active matching strategy |
| UX00-NAV-003 | P1 | No Global vs Workspace chrome mode | Dual-mode shell |
| UX00-PER-001 | P1 | CMD/Create ignore permissions | Action registry + permissions |
| UX00-PER-002 | P1 | Sidebar over-exposure | Nav registry permissions |
| UX00-PER-004 | P1 | FE perms vs CP AuthGuard | Permission bags documented |
| UX00-TOP-001 | P1 | Notifications → /operations only | Typed notification destinations |

## Success criteria for UX-01 (this phase)

1. Full document tree delivered under this folder.  
2. Every P0/P1 maps to at least one architectural decision or explicit open risk.  
3. Current (CONFIRMED) routes distinguished from TARGET proposals.  
4. URL model decision recorded as **PROVISIONAL** until human validation (UX00-27 condition).  
5. No claim that UX-01 “implements” Wave remediations — remediations are baseline notes only.  
6. UX01-29 states READY / READY WITH CONDITIONS / NOT READY for UX-02.

## Authority

UX-01 decisions that conflict with CONFIRMED UX-00 evidence must be flagged in the Decision Register — never silently overridden.

