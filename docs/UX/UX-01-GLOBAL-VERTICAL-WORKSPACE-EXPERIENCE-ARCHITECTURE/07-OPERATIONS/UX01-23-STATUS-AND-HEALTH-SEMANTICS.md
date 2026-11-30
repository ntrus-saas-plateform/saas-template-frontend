# UX01-23 — Status and Health Semantics

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-13, RUN-001/002/004.  
> **Date:** 2026-11-23

## Problem

Operators confuse lifecycle dots, runtime probes, billing state, and subscription state. Tooltips historically leaked BB URLs (RUN-001). Switcher dots lacked legend (RUN-002).

## Canonical vocabulary

| Indicator | Definition | Owner domain | Typical scopes |
|---|---|---|---|
| **Availability** | Endpoint/service reachable | P9 / BB probe | global, vertical, BB |
| **Health** | OK / degraded / down (logical) | P9 | global, vertical, tenant |
| **Readiness** | Ready to activate or accept load | P7 (activation) — distinct from market readiness studio | vertical, request |
| **Runtime** | Live probe result for a backend/runtime | P9 + BB | vertical, BB |
| **Provisioning** | Workflow / request progress | P7 | request, vertical |
| **Tenant status** | Tenant lifecycle in P8 | P8 | tenant |
| **Subscription status** | Contract/subscription lifecycle | P5 | subscription |
| **Billing status** | Invoice/payment/financial state | P6 | invoice, account |
| **Workspace status** | Session + vertical membership/lifecycle in Edge | Workspace / Vertical | workspace session |

## Hard separations

| Do not treat as equal | Why |
|---|---|
| Payment success ≡ Activation | P6 ≠ P7 |
| Subscription active ≡ Tenant healthy | P5 ≠ P8/P9 |
| Runtime green ≡ Commercially good | Probe ≠ revenue |
| Vertical lifecycle ≡ Workspace session | Product state ≠ Edge session |
| Market readiness page ≡ Provisioning readiness | Different studios (UX00-04) |

## Display contract

Every indicator instance in UI must expose:

1. **Label** (text — not color alone)  
2. **Scope** (`global` | `vertical:{id}` | `tenant:{id}` | …)  
3. **Freshness** (absolute timestamp or relative + tooltip absolute)  
4. **Source** (optional: “Runtime probe”, “P7 workflow”)  

### Redaction

| Audience | May see |
|---|---|
| `workspace:read` (typical) | Health label, readiness, timestamps |
| Elevated platform ops (as product defines) | Additional diagnostics **without** casually exposing secrets |
| Nobody in Edge tooltips | Raw BB base URL (D-09) |

## Switcher legend (required)

Document next to lifecycle + runtime dots:

- Lifecycle = vertical product lifecycle  
- Runtime = probe health for that vertical’s backend binding  
- Missing active workspace = empty / “None” — never fake first item  

## Mapping to chrome

| Surface | Indicators |
|---|---|
| Topbar BB/runtime chip | Runtime/availability for current context; gated |
| Switcher rows | Lifecycle + runtime dots + legend |
| Ops module | Full vocabulary table |
| Tenant detail | Tenant status + related runtime |
| Subscription detail | Subscription status; links to billing/provisioning **as related** |

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-H1 | No status-only-by-color in shell chips. |
| AC-H2 | Switcher includes accessible legend. |
| AC-H3 | BB URL absent from DOM for non-elevated DTO/UI. |
| AC-H4 | Copy never equates billing paid with provisioned active. |
