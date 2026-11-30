# UX01-22 — Operational Experience

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-13 Runtime, UX00-14 Journeys, RUN-*, TOP-001, P9.  
> **Date:** 2026-11-23

## Mission

Give Global and Workspace operators a coherent way to observe health, triage alerts, open diagnostics, and reach evidence — always with **scope** and **freshness**.

## Global operational overview

| Element | Purpose |
|---|---|
| Portfolio availability strip | Which verticals/BBs are reachable |
| Open incidents count | P9 cross-vertical (permissioned) |
| Provisioning backlog | P7 control-plane queue pressure |
| BB registry health | G11 without URL leakage |
| Alert inbox | Typed alerts (UX01-21) |

Entry: `/edge/operations` + Portfolio home widgets (target density).

## Workspace operational overview

| Element | Purpose |
|---|---|
| Vertical runtime chip | Scoped to active vertical |
| Tenant health summary | P8 × P9 |
| Activation / readiness queue | P7 for this vertical |
| Vertical alerts | Filtered by `verticalId` |
| Recent operational history | Last N events |

Shown on Workspace Overview and Operations module when `mode=workspace`.

## Alert model (summary)

See UX01-21. Alerts always carry: severity, scope, freshness, typed `href`.

## Incident model (summary)

See UX01-24. Incidents are P9-owned; UI does not invent a second store.

## Diagnostic navigation pattern

```
Alert / Incident
  → Resource (tenant | request | subscription | BB chip)
    → Evidence (P7 evidence / audit event)
      → Related domain (billing only if financial; never confuse with activation)
```

## Operational history

- Global: platform-wide event stream (permissioned).  
- Workspace: vertical-filtered.  
- Each row: timestamp, scope, actor/system, deep link.

## Evidence access

Provisioning evidence and certification artifacts are first-class routes (register orphans like keycloak). Tooltips never replace evidence pages for security-sensitive data.

## Runtime polling

| Rule | Detail |
|---|---|
| Interval | Keep current order of magnitude (~10s) unless product changes |
| Background | Pause or backoff when `document.hidden` (UX00-RUN-003 **TARGET**) |
| Failure | Show stale + error; do not fabricate OK |
| Redaction | No BB URL in UI (RUN-001 / D-09) |

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-O1 | Every status chip shows scope + freshness + text label. |
| AC-O2 | Alert click lands on typed resource when type known. |
| AC-O3 | Non-privileged users cannot observe BB base URL. |
| AC-O4 | Workspace ops views filter to confirmed active vertical only. |
