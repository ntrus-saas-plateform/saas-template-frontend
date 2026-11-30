# UX-00 — Global & Vertical Workspace Functional Audit

| Field | Value |
|---|---|
| Status | **Audit documentation complete** for stakeholder review |
| Mode | Read-only — no application code changes by this audit |
| Frontend | `ntrus-saas-plateform/saas-template-frontend` @ **`feature/console`** |
| Backend | `ntrus-saas-plateform/saas-templates-backend` @ **`feature/console`** |
| Doc root | `saas-template-frontend/docs/UX/UX-00-GLOBAL-VERTICAL-WORKSPACE-AUDIT/` |
| Date | 2026-11-23 |

## Invariants

1. **Vertical = Product = Workspace management perimeter**  
2. **Workspace ≠ Tenant** (tenant ∈ exactly one vertical)  
3. Domains **P5–P12** keep ownership  
4. Edge = Control Plane; Business Backend = tenant IAM + business logic  
5. Global views supervise — not second sources of truth  

## Pre-existing Git dirt (not UX-00)

| Repo | Porcelain at audit start |
|---|---|
| frontend | **49** |
| backend | **22** |

This audit only adds/updates files under **this folder**.

## Document map (31 mandated artifacts)

| Folder | Files |
|---|---|
| [00-GOVERNANCE](./00-GOVERNANCE/) | Mandate, Scope & Method, Evidence Standards |
| [01-ARCHITECTURE](./01-ARCHITECTURE/) | Existing architecture, Dependency map, Domain ownership |
| [02-NAVIGATION](./02-NAVIGATION/) | Route inventory, Sidebar, Topbar, Command menu |
| [03-WORKSPACE-CONTEXT](./03-WORKSPACE-CONTEXT/) | Switcher, Context switching, Cache isolation |
| [04-SECURITY](./04-SECURITY/) | Permission audit, Security findings |
| [05-OPERATIONS](./05-OPERATIONS/) | Runtime status, Operational journeys |
| [06-UX-QUALITY](./06-UX-QUALITY/) | Responsive, Accessibility, UX states |
| [07-FUNCTIONAL-AUDIT](./07-FUNCTIONAL-AUDIT/) | Global console, Vertical workspace, Journeys, Gaps |
| [08-FINDINGS](./08-FINDINGS/) | Issue / Risk / Dependency registers |
| [09-READINESS](./09-READINESS/) | Target IA, Acceptance criteria, **UX-01 readiness** |

## Executive decision

**READY WITH CONDITIONS** — [UX00-27](./09-READINESS/UX00-27-UX01-READINESS-REPORT.md)

Findings: **37** (P0:3 · P1:9 · P2:12 · P3:8 · P4:5)

Prior informal notes under `docs/ux-00/` are **superseded** by this tree.
