# UX01-19 — Action and Command Model

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** PER-001, NAV-006, CTX-003, P12 audit needs.  
> **Date:** 2026-11-23

## Mission

Unify Create, Command Menu, Quick Actions, and Contextual Actions under one action model so unauthorized or duplicate static commands cannot drift.

## Action schema

```ts
type EdgeAction = {
  id: string;
  scope: "global" | "workspace" | "contextual";
  domain: string;
  permission: { anyOf: string[] } | { allOf: string[] };
  conditions?: Array<
    | "hasActiveWorkspace"
    | "resourceLoaded"
    | "notSwitching"
    | "modeGlobal"
    | "modeWorkspace"
  >;
  confirm?: { title: string; body: string; tone?: "danger" | "default" };
  processing: "sync" | "async-job";
  result: Array<"navigate" | "toast" | "refresh" | "open-panel">;
  audit: boolean;
  destinationRouteId?: string;
  href?: string;
};
```

## Surface responsibilities

| Surface | May show |
|---|---|
| Global Command Center | `scope=global` + switch-to-workspace |
| Workspace Command Center | `scope=workspace` + exit-to-platform |
| Command Menu | Union filtered by mode/conditions/perms |
| Quick Actions | Contextual subset bound to row type |
| Create Actions | Actions flagged create; Topbar + CMD |
| Contextual Actions | Detail header; resource id required |

## Lifecycle

```
idle → (confirm?) → pending → success | error
```

Workspace switch actions are owned by UX01-16 state machine; UI must set `notSwitching` false for other mutations while pending.

## Audit

When `audit=true`, confirmation is recommended; success/failure should be attributable (actor, action id, scope, resource).

## Anti-patterns

- Static CMD lists disconnected from registry.  
- Create button showing actions the page would 403.  
- Optimistic mode flip on switch without rollback.  
- Duplicate ids with different labels across surfaces.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-A1 | Every Create/CMD item maps to one `EdgeAction.id`. |
| AC-A2 | Actions with `notSwitching` disabled during `SwitchPending`. |
| AC-A3 | `audit=true` actions require confirm when mutating. |
