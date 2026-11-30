# UX01-14 — Breadcrumb & Contextual Navigation

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-04 crumbs notes, CRUMB-001, TOP-001.  
> **Date:** 2026-11-23

## Breadcrumb model

```
{ModeRoot} / {VerticalName?} / {Domain} / {ResourceTitle|Detail} / {Child}
```

| Mode | ModeRoot |
|---|---|
| Global | Platform |
| Workspace | Workspace |

## Resolvers

| Strategy | Use | Failure |
|---|---|---|
| `static` | Registry label | — |
| `path` | Segment → label map | Must include **portal**, **keycloak**, provisioning segments (CRUMB-001) |
| `resource-title` | API display name | Fallback `"Detail"` (current behavior) |

Crumbs are path-derived today (CONFIRMED in UX-00); pages do not set custom crumb props. Target may add optional page override later — not required for UX-01.

## Contextual navigation

| Pattern | Behavior |
|---|---|
| Related domain links | On detail pages; caption includes SoT (“Billing owns invoices”) |
| Notification deep links | Typed `href` (UX01-21) |
| Action Center | In-flight switch/jobs (UX01-21) |
| Cross-vertical escape | “View in Platform” when on dual-mode page |

## Resource navigation

List → detail → nested evidence. Preserve list filters in query string when returning (**TARGET**).

## Switch interaction

On `resource-bound` routes, successful switch may replace crumbs via redirect to workspace overview (UX01-18).

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-BC1 | keycloak + portal have human labels in map. |
| AC-BC2 | Workspace crumbs include vertical display name when confirmed. |
| AC-BC3 | Related links never imply consumer domain is SoT. |
