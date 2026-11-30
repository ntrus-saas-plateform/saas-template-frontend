# UX-04 — Workspace Architecture

## Identity

Vertical = Product = Workspace. Confirmed via bootstrap `activeWorkspace` / `activeVerticalId` (`resolveConfirmedVerticalId`). Workspace ≠ tenant ≠ account ≠ subscription.

## Context

| Field | Source |
|-------|--------|
| `activeVerticalId` | Server-confirmed bootstrap |
| `chromeMode` | `workspace` iff confirmed vertical |
| `permissions` | Bootstrap effective permissions |
| Switch | `switchWorkspace` / `exitWorkspace` |

## Isolation

1. Server session (`edgeApi.switchWorkspace` / `revokeWorkspaceSession`) is authoritative.
2. On switch/exit: removeQueries for `["edge"]`, `["tm"]`, `["p9"]` then re-bootstrap.
3. Workspace dashboard queries include `verticalId` in queryKey and API params.
4. Frontend filtering alone is never security — AuthZ remains backend.

## Navigation (workspace chrome)

- Workspace · Overview / Products  
- Customers & growth · Accounts, Acquisition, Sales  
- Commercial · Offers, Subscriptions, Billing, Revenue  
- Tenants & delivery · Tenants, Provisioning, Operations  
- Admin · Configuration, Administration  

Global Console groups remain for ecosystem-only tools; `workspaceManagedHrefs` hides duplicates.

## API ownership

P5 Subscriptions · P6 Billing · P7 Provisioning · P8 Tenants · P9 Ops · P10 Acquisition · P11 Revenue · Workspace memberships/config via vertical APIs.
