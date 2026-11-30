# UX01-20 — Cross-Domain Workflows

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-03 Domain Ownership; P5–P12 boundaries.  
> **Date:** 2026-11-23

## Principle

Events, commands, reads, and business decisions flow **with** ownership. A consumer domain may **display** and **navigate** to an owner domain; it must never become that domain’s source of truth in UI copy, edit paths, or caches.

## Workflow catalog

### Customer → Commercial

| Aspect | Spec |
|---|---|
| Type | Command / read |
| Owner | Sales / Commercial |
| UX | Account/lead opens opportunity or attaches offer |
| Forbidden | Billing creating “commercial truth” |

### Commercial → Subscription

| Aspect | Spec |
|---|---|
| Type | Business decision → command |
| Owner after accept | **P5** |
| UX | “Convert to subscription” lands in P5 create/detail |
| Forbidden | Commercial page silently mutating subscription SoT fields without P5 API |

### Subscription → Entitlements

| Aspect | Spec |
|---|---|
| Type | Domain event / derived read |
| Owner | **P5** |
| UX | Entitlements panel on subscription detail |
| Forbidden | Provisioning UI editing entitlements as master |

### Subscription → Billing

| Aspect | Spec |
|---|---|
| Type | Event / instruction |
| Owner of invoices | **P6** |
| UX | Link “Invoices for this subscription” |
| Forbidden | Treating invoice paid as subscription lifecycle SoT |

### Subscription → Provisioning authorization

| Aspect | Spec |
|---|---|
| Type | Decision / event |
| Signal owner | **P5** |
| Execution owner | **P7** |
| UX | “Authorized to provision” vs “Provisioning running” as distinct statuses (UX01-23) |

### Provisioning → Readiness → Activation

| Aspect | Spec |
|---|---|
| Type | Events then command |
| Owner | **P7** |
| UX | Request → workflow → readiness → activate; evidence links |
| Forbidden | Payment success alone toggling activated |

### Tenant → Operations

| Aspect | Spec |
|---|---|
| Type | Read / navigate |
| Identity owner | **P8** |
| Ops owner | **P9** |
| UX | Tenant detail → related health/incidents |
| Forbidden | Ops renaming tenant lifecycle |

### Billing → Financial reconciliation

| Aspect | Spec |
|---|---|
| Type | Command / read |
| Owner | **P6** |
| UX | Reconciliation views inside Billing |
| Forbidden | Revenue module posting reconciling adjustments as ledger |

### Operations → Incident management

| Aspect | Spec |
|---|---|
| Type | Command |
| Owner | **P9** |
| UX | UX01-24 |

### Revenue Intelligence → Authoritative domains

| Aspect | Spec |
|---|---|
| Type | Read-only aggregates |
| Owner | **P11** as consumer |
| UX | Widgets link out to subs/invoices/tenants |
| Forbidden | Editing MRR as if it were invoice truth |

## Sequence sketch — sell to activate

```mermaid
sequenceDiagram
  participant Sales
  participant P5 as P5 Subscription
  participant P6 as P6 Billing
  participant P7 as P7 Provisioning
  participant P9 as P9 Ops

  Sales->>P5: accept offer / create subscription
  P5->>P6: billing schedule / instructions
  P5->>P7: authorize provision
  P7->>P7: workflow / readiness
  P7->>P9: runtime becomes observable
  Note over P6,P7: Paid invoice does not skip P7 activation
```

## UX copy rules

- Cross-links use owner captions.  
- Status chips use vocabulary from UX01-23.  
- Global supervision views use the same ownership labels as Workspace management views.
