# UX00-09 — Context Switching Audit

> **Classification:** UX-00 audit evidence (read-only).  
> **Date:** 2026-11-23

## Observed order (CONFIRMED)

1. User selects vertical (Switcher pending **or** CMD without pending)  
2. `POST .../workspaces/switch`  
3. CP validates admin + membership + operational vertical; revokeAll; create session  
4. BFF stores opaque token + `activeVerticalId`; strips token from browser JSON  
5. Optional Keycloak refresh (non-fatal on fail)  
6. `invalidateQueries(["edge"])`  
7. `session.refresh()`  
8. Bootstrap refetch → permissions/activeWorkspace  
9. Switcher clears pending  

Evidence: `edge-platform-provider.tsx:L49-L54`, BFF proxy L91-L128, `SwitchWorkspaceUseCase`.

## Atomicity

| Risk | Status |
|---|---|
| New name + old data | Possible (`tm` / unscoped) |
| New name + old permissions | Brief window until bootstrap |
| CMD concurrent switch | No pending lock |
| Route rewrite | Absent |

**Verdict:** Server session atomic; **UI not atomic**.

## Error / rollback

| Failure | Observed |
|---|---|
| API error | Pending clears; **no** user error UI |
| CMD fail | Silent |
| Membership/vertical forbidden | CP FORBIDDEN |
| Bootstrap desync after BFF save | Possible if invalidate/refresh fails |

## ActiveVerticalId sources (CONFIRMED multi-source)

1. BFF session `activeVerticalId`  
2. `activeWorkspace.vertical.id` / session.verticalId  
3. Switcher/display fallback `workspaces[0]`  
4. Workspace configuration page fallback `[0]`  
5. Edge session provider field  

## Current vs target

```mermaid
sequenceDiagram
  participant U as User
  participant P as Provider
  participant CP as CP
  Note over U,CP: CURRENT - UI may show mixed state
  U->>P: switch
  P->>CP: POST
  P->>P: invalidate edge only
  Note over U,CP: TARGET RECOMMENDATION
  U->>P: switch
  P->>P: pending + block mutations
  P->>CP: POST
  alt ok
    P->>P: removeQueries prior vertical scopes
    P->>P: bootstrap confirm
    P->>P: route policy
  else err
    P->>P: keep prior + error
  end
```
