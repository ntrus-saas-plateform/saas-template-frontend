# UX00-14 — Operational Journeys

> Companion to UX00-20 focused on ops/runtime.  
> **Date:** 2026-11-23

## Incident path (code)

| Step | Status | Evidence |
|---|---|---|
| Detect BB down | Implemented | BusinessBackendStatusChip + poll |
| Detect vertical runtime down | Implemented | RuntimeStatusDot |
| Detect ops alerts | Implemented | Topbar notifications (permissioned) |
| Qualify severity | Partial | Alert severity field shown |
| Identify scope | Partial | Vertical vs BB; limited in inbox |
| Navigate to resource | Partial | Forced `/edge/operations` |
| Diagnose / act | Partial | Operations module |
| Audit | Partial | Audit page exists |

## Provisioning ops path

Registry → capacity → workflows → product-control → requests: **Implemented** as separate studios (CONFIRMED routes). Cross-studio guided journey E2E: **NOT VERIFIED**.
