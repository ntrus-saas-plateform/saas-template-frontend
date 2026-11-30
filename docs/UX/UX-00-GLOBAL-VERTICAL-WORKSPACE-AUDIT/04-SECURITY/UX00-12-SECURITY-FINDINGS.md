# UX00-12 — Security Findings

> **Classification:** UX-00 audit evidence (read-only).  
> **Date:** 2026-11-23

## Positive controls (CONFIRMED)

| Control | Evidence |
|---|---|
| Edge isolated from ERP AuthGate/OrgSwitcher | `(edge-console)/layout.tsx` comment + providers |
| Workspace opaque token not returned to browser after switch | BFF strips `token` `edge-backend/[...path]/route.ts:L107-L112` |
| CSRF on mutating edge-backend | `assertEdgeCsrf` |
| Session rotate on switch | `SwitchWorkspaceUseCase` revokeAll + create |
| CP permission decorators on controllers | e.g. workspaces, runtime-status |
| FE permission helpers fail closed on empty | `permissions.ts` |

## Findings

| ID | Severity | Class | Summary |
|---|---|---|---|
| UX00-RUN-001 | P0 | CONFIRMED | BB control URL in tooltips/sr-only |
| UX00-CTX-002 | P0 | CONFIRMED | Cross-vertical UI cache (`tm` / unscoped keys) |
| UX00-CTX-001 | P0 | CONFIRMED | Silent wrong active vertical |
| UX00-PER-004 | P1 | CONFIRMED | FE effective bag ≠ AuthGuard-only CP bag |
| UX00-PER-001/002 | P1 | CONFIRMED | Over-exposed Create/nav affordances (authz still CP) |
| UX00-TOP-002 | P2 | CONFIRMED | localhost docs link unsuitable for prod |

## Threat notes

- UI visibility ≠ authorization — CP must remain SoT (**CONFIRMED** pattern).  
- Tenant IAM is **out of Edge** — do not merge with Edge administrator identity (**mandate + layout isolation**).  
- Runtime report may include `tenantRef` / details — least privilege review **PARTIALLY CONFIRMED** (fields exist; audience policy NOT VERIFIED beyond URL).

## Residual

Penetration testing, live 403 matrix across all 59 routes, and Keycloak role assignment audits: **NOT VERIFIED**.
