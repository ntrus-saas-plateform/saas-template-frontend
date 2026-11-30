# UX01-DECISION-REGISTER

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Decision status legend

| Status | Meaning |
|---|---|
| **ACCEPTED** | Adopted for target architecture |
| **PROVISIONAL** | Recommended; needs human validation before UX-02 implementation |
| **OPEN** | Requires stakeholder choice |
| **DEFERRED** | Intentionally later than UX-02 shell work |

---

## D-01 — Dual chrome modes: Global Console vs Vertical Workspace

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | NAV-003, IA-001, UX00-25 |
| Decision | Shell always operates in exactly one mode: `global` or `workspace`. |
| Impact | Switcher, sidebar groups, CMD filter, topbar title, permissions bag. |
| Risk | Partial migration leaves hybrid chrome. |
| AC | User can name current mode; Workspace nav hidden/disabled without confirmed active vertical. |

## D-02 — Vertical = Product = Workspace perimeter

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| Decision | One vertical ↔ one product perimeter ↔ one management workspace. Workspace ≠ tenant. |
| AC | No UI copy conflates “workspace” with “tenant”. |

## D-03 — URL model

| Field | Value |
|---|---|
| Status | **ACCEPTED (phased)** |
| UX-00 | UX00-27 condition #2; IA-003 |
| Options | **A** Flat `/edge/…` + server session · **B** `/edge/workspaces/[verticalId]/…` for management routes |
| Decision | **Phased:** flat App Router remains SoT for pages. Prefixed aliases `/edge/workspaces/[verticalId]/[[...slug]]` activate the workspace then `replace` to the flat path. Shareable links via `toWorkspacePrefixedPath`. Full tree migration deferred. |
| Implemented | Deep-link resolver page + route-policy helpers (post UX-01 design). |
| Risk | Operators may bookmark aliases; resolver must stay stable. |

## D-04 — Server session is sole authority for active workspace

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | CTX-001, CTX-005 |
| Decision | UI displays only bootstrap-confirmed `activeVerticalId`. No `workspaces[0]` write binding. |
| Note | Post-UX-00 mitigation exists in FE; architecture treats this as permanent contract. |

## D-05 — Cache isolation contract

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | CTX-002 |
| Decision | On switch: remove/evict `edge` + `tm` (and any future workspace-prefixed keys) for prior vertical; workspace queries must include verticalId in key. |
| AC | After A→B, no A-scoped results render in workspace views. |

## D-06 — Route compatibility policy on switch

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | CTX-004 |
| Decision | Registry classifies routes: `global-only` · `workspace-compatible` · `resource-bound` · `orphan-ok`. Incompatible → redirect to workspace overview or global portfolio. |
| AC | Documented policy; deep links never silently show foreign-vertical resources as current. |

## D-07 — Single Nav / Action / Create registry

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | IA-002, NAV-006, PER-001/002 |
| Decision | Sidebar, CMD, Create, permission filters, breadcrumbs labels share one registry schema (see UX01-10). |
| Note | `nav-registry.ts` is a post-audit seed; UX-01 defines the **target schema**, not claiming completeness. |

## D-08 — No false twin destinations

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | NAV-001 |
| Decision | Workspace mode may only surface destinations that are scoped (data + permission + copy) OR clearly labeled “Platform view”. Identical href without scope = forbidden as Workspace twin. |

## D-09 — Runtime / infra redaction

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | RUN-001 |
| Decision | Non-elevated UI never receives BB base URL. Tooltips show readiness/health labels only. |
| Note | FE+BE remediations noted as MITIGATED; contract remains. |

## D-10 — Permission bags: Global vs Workspace

| Field | Value |
|---|---|
| Status | **PROVISIONAL** |
| UX-00 | PER-004 |
| Decision | Document two bags: Platform/global codes vs vertical-scoped codes. UI must not imply vertical-only codes unlock global-only CP endpoints. |
| Requires | Backend alignment review (OptionalWorkspaceGuard matrix still incomplete per residual risk). |

## D-11 — Typed notifications

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| UX-00 | TOP-001 |
| Decision | Alerts carry `resourceHref` / type; default dump to `/edge/operations` only when type is operational-generic. |

## D-12 — Domain packaging target

| Field | Value |
|---|---|
| Status | **ACCEPTED (packaging)** / **DEFERRED (full feature build)** |
| UX-00 | UX00-21 |
| Decision | Existing Platform modules remain SoT for data; UX packages them under Global (supervision) or Workspace (management) without inventing duplicate SoT. Full feature completeness is not UX-01 delivery. |

## D-13 — Tenant IAM stays in Business Backend

| Field | Value |
|---|---|
| Status | **ACCEPTED** |
| Decision | Edge never hosts Tenant IAM / Biz Org management UX. |

## Decisions requiring human validation before UX-02

1. **D-03 URL model** (A / B / phased).  
2. **D-10** OptionalWorkspaceGuard coverage acceptance.  
3. Whether Workspace Commercial/Billing become **true scoped modes** on flat URLs or wait for prefixed URLs.  
4. Acceptance that live E2E journeys 01–07 remain **NOT VERIFIED** (UX00-27).  

