# UX01-16 — Context Switching State Machine

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 CTX-001/002/003/004/005; UX00-25 context principles.  
> **Date:** 2026-11-23

## Goals

From the user’s point of view, workspace transition is **atomic**: until the server confirms the new active vertical, the UI must not present that vertical as confirmed, must not enable its mutations, and must not show its data mixed with the previous vertical’s data.

## State diagram

```mermaid
stateDiagram-v2
  [*] --> Unauthenticated
  Unauthenticated --> IdleGlobal: login + bootstrap (no active vertical)
  Unauthenticated --> IdleWorkspace: login + bootstrap (confirmed activeVerticalId)
  IdleGlobal --> SwitchPending: switch(target)
  IdleWorkspace --> SwitchPending: switch(target)
  IdleWorkspace --> Revoking: exit_or_revoke
  SwitchPending --> IdleWorkspace: bootstrap_ok
  SwitchPending --> SwitchFailed: bootstrap_err_or_network
  SwitchFailed --> IdleGlobal: previous was global / none
  SwitchFailed --> IdleWorkspace: previous confirmed vertical
  Revoking --> IdleGlobal: revoke_ok
  Revoking --> IdleWorkspace: revoke_err (keep prior)
  IdleGlobal --> Unauthenticated: logout
  IdleWorkspace --> Unauthenticated: logout
```

## State definitions

| State | Confirmed vertical | Mutations | Nav mode | Data shown |
|---|---|---|---|---|
| `Unauthenticated` | none | none | auth | login |
| `IdleGlobal` | none | global-only | global | global queries |
| `IdleWorkspace(V)` | V | global + V-scoped | workspace | V-scoped + allowed global |
| `SwitchPending(T)` | **previous** still | **blocked** for scope change | chrome shows pending → T | previous data or skeleton; **not** T as truth |
| `SwitchFailed` | previous | previous rules | previous mode | previous; error banner |
| `Revoking` | previous until done | blocked | pending exit | previous |

## Events

| Event | Payload | Emitted by |
|---|---|---|
| `switch` | `targetVerticalId` | Workspace Switcher, Command Menu (**same API**) |
| `bootstrap_ok` | bootstrap DTO with `activeVerticalId` | Provider after BFF success |
| `bootstrap_err` | error code/message | Provider |
| `exit_or_revoke` | — | Switcher “Platform / Global”, explicit revoke |
| `logout` | — | User menu |

## Sequence — happy path A → B

```mermaid
sequenceDiagram
  actor User
  participant UI as Shell/Provider
  participant BFF as Edge BFF
  participant CP as Control Plane
  participant RQ as React Query

  User->>UI: select vertical B
  UI->>UI: state=SwitchPending(B)
  UI->>UI: disable workspace mutations
  UI->>BFF: switch workspace B (shared helper)
  BFF->>CP: establish session
  CP-->>BFF: ok
  BFF-->>UI: ok
  UI->>BFF: bootstrap refresh
  BFF-->>UI: activeVerticalId=B
  UI->>RQ: removeQueries edge + tm (+ ws)
  UI->>UI: apply route compatibility policy
  UI->>UI: state=IdleWorkspace(B)
  UI->>RQ: refetch scoped queries for B
```

## Failure scenarios

| # | Scenario | Required behavior | UX-00 |
|---|---|---|---|
| F1 | Network / 5xx on switch | Stay on previous confirmed; toast/banner error; leave `SwitchPending` | CTX-003 |
| F2 | 403 / not member | Same as F1; permission copy | CTX-003 |
| F3 | Switch HTTP ok but bootstrap still A or empty | Treat as failure; **no** inferred `[0]` | CTX-001, CTX-005 |
| F4 | User navigates during pending | Allow read-only navigation per policy; block Create/mutate | CTX-003 |
| F5 | In-flight RQ for A returns after B confirmed | Discard via key/vertical gate | CTX-002 |
| F6 | On resource-bound route of A while switching to B | After success → redirect overview/portfolio | CTX-004 |
| F7 | Revoke fails | Remain `IdleWorkspace`; show error | — |

## Security requirements

1. Client never invents `activeVerticalId`.  
2. Pending target is **display intent only**, not authorization.  
3. Workspace token/cookie changes only via BFF.  
4. Audit: record attempted, succeeded, failed switches when P12 pipeline available.  
5. Runtime/BB chips remain redacted (RUN-001) across states.

## Cache isolation hook

On every transition into `IdleWorkspace(new)` or `IdleGlobal` from a prior workspace, execute UX01-17 eviction **before** rendering new lists as authoritative.

## Route compatibility hook

On entering `IdleWorkspace(new)`, run UX01-18 against current path; redirect if `resource-bound` to foreign vertical.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-S1 | Failed switch never shows target vertical as confirmed in switcher/topbar. |
| AC-S2 | User always sees a visible error on failure (no silent catch). |
| AC-S3 | During pending, Create and vertical mutations are disabled. |
| AC-S4 | Switcher and CMD call the same switch helper. |
| AC-S5 | After A→B success, no A-scoped rows render (with UX01-17). |
| AC-S6 | Incompatible deep links are rewritten per UX01-18. |

## Post-UX-00 baseline note

FE remediations may already expose `contextSwitchStatus`, shared switch helper, and route policy seeds. This document is the **contract** UX-02 must preserve and test — mitigations do not close architecture ownership.
