# UX01-24 — Incident Experience

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** P9, TOP-001, UX00-14.  
> **Date:** 2026-11-23

## Mission

Provide a consistent incident triage path from notification → scoped list → detail → evidence/related resources, without inventing a second incident SoT in the Edge UI.

## Incident model (UX target)

| Field | Meaning |
|---|---|
| `id` | Stable incident identifier |
| `severity` | info / warning / critical |
| `status` | open / acknowledged / resolved |
| `scope` | global \| vertical \| tenant (+ ids) |
| `title` / `summary` | Human readable |
| `openedAt` / `updatedAt` | Freshness |
| `linkedResources` | tenants, requests, BBs (ids + hrefs) |
| `timeline` | Events |
| `evidenceRefs` | Links to P7 evidence / audit |

**SoT:** Platform operations / incident services (P9). UI is consumer.

## Global vs Workspace

| Mode | List filter | Mutations |
|---|---|---|
| Global | All verticals caller may see | Platform ops actions |
| Workspace | Confirmed `activeVerticalId` only | Vertical ops actions |

## Navigation

| Entry | Destination |
|---|---|
| Typed notification `type=ops` with incident id | Incident detail or ops filtered view |
| Generic ops alert | `/edge/operations?alert={id}` |
| Tenant detail “related incidents” | Filtered ops |
| Runtime degraded chip | Ops diagnostic for that scope |

## UX states

| State | UI |
|---|---|
| Loading | Skeleton list |
| Empty | Honest empty — not “all green” without data |
| Error | Retry; keep last freshness if any |
| Forbidden | Permission empty state (PER-003 unevenness → standardize in UX-02) |

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-I1 | Incident deep links do not all collapse to unfiltered `/edge/operations` when type is known. |
| AC-I2 | Workspace incident lists never show other verticals’ incidents after switch. |
| AC-I3 | Severity always has text + icon, not color alone. |
