# UX01-21 — Notification and Alert Experience

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-TOP-001; ops `?alert=` deep-link remediation noted as MITIGATED seed.  
> **Date:** 2026-11-23

## Mission

Notifications and alerts must route operators to the **correct resource** with correct **scope**, not dump every item on `/edge/operations`.

## Alert schema (target)

```ts
type EdgeAlert = {
  id: string;
  type: "ops" | "provisioning" | "billing" | "security" | "workspace" | "commercial";
  severity: "info" | "warning" | "critical";
  scope: {
    kind: "global" | "vertical" | "tenant" | "subscription" | "request";
    id?: string;
    verticalId?: string;
  };
  title: string;
  body?: string;
  freshness: string; // ISO-8601
  href: string;      // typed deep link
  requiresWorkspace?: boolean;
};
```

## Deep-link policy (D-11 / TOP-001)

| Type | Preferred href | Fallback |
|---|---|---|
| ops / incident | Incident or ops filtered URL | `/edge/operations?alert={id}` |
| provisioning | Provisioning request / workflow instance | Provisioning list |
| billing | Invoice / billing detail | `/edge/billing` |
| security | Security or audit event | `/edge/security` or `/edge/audit` (global) |
| workspace | Workspace overview / admin | `/edge/workspace` |
| commercial | Opportunity / plan | Sales/commercial detail |

**Forbidden:** hard-coding all notification clicks to `/edge/operations`.

## Topbar inbox behavior

1. Permission-filter alerts.  
2. Show severity + scope chip + relative time.  
3. On click: navigate to `href`; if `requiresWorkspace` and no active vertical → empty CTA to switch (no silent `[0]`).  
4. Mark read locally/server as APIs allow (do not invent endpoint in UX-01).

## Action Center (target, distinct from inbox)

| Contents | Purpose |
|---|---|
| In-flight workspace switch | CTX-003 visibility |
| Failed switch / revoke | Recovery |
| Long-running provisioning jobs | Operator awareness |
| Critical unacked alerts | Shortcut |

Action Center is **not** a second notification SoT; it projects known in-flight UI/system tasks.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-N1 | ≥1 alert type deep-links to a non-operations resource in tests. |
| AC-N2 | Alert rows show scope + freshness. |
| AC-N3 | Click with missing workspace never activates `workspaces[0]`. |
