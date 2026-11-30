# UX00-10 — Cache Isolation Audit

> **Classification:** UX-00 audit evidence (read-only).  
> **Date:** 2026-11-23

## Switch invalidation (CONFIRMED)

```ts
await queryClient.invalidateQueries({ queryKey: ["edge"] });
```

`[frontend] providers/edge-platform-provider.tsx:L52`

**Insufficient alone** for isolation.

## Matrix

| Query key | Domain | WS-dependent | Context in key | Invalidation | Risk |
|---|---|---|---|---|---|
| `["edge","bootstrap"]` | Platform | Yes | payload | Yes | Low |
| `["edge","runtime-status"]` | Runtime | Global report | No | Yes | OK if global |
| `["edge","header","ops-health", verticalId]` | Ops | Yes | Yes | Yes | Low |
| `["edge","header","alerts"]` | Ops | Maybe | No | Yes | Medium |
| `["edge","billing",…, activeVerticalId]` | P6 | Mixed | Partial | Yes | Medium |
| `["edge","billing","accounts"]` etc. | P6 | Likely | Often no | Yes | Medium |
| `["edge","commercial",…]` | Commercial | Mixed | product/market | Yes | Medium |
| `["edge","subscriptions",…]` | P5 | Mixed | Often id-based | Yes | Medium (cross-id) |
| `["tm","tenants", filters, activeVerticalId]` | P8 | Yes | Yes | **No** | **High** |
| `["tm","portfolio", activeVerticalId]` | P8 | Yes | Yes | **No** | **High** |
| `["tm", queues…]` | P8 | Often lists | No | **No** | High |
| Local React state in studios | Various | Yes | N/A | No | Medium |

Evidence tm keys: `[frontend] edge-tenant-management-module.tsx` (~L271+).

## Risks examined

| Risk | Class |
|---|---|
| Stale data after switch | CONFIRMED possible |
| Previous workspace data visible | CONFIRMED possible (tm) |
| Stale permissions | Brief until bootstrap — PARTIAL |
| In-flight requests | NOT VERIFIED cancellation policy |
| Late responses applying to new context | PARTIALLY CONFIRMED (no generation/request id guard found in provider) |
| Shared cache across contexts | CONFIRMED for unscoped keys |
| Local state not reset | PARTIALLY CONFIRMED (module-dependent) |

## Recommendation (not a blanket wipe)

1. Standard: workspace-scoped keys **must** include stable `verticalId`.  
2. On switch: `removeQueries` for previous vertical prefixes (`edge` + `tm` + domain).  
3. Do **not** rely solely on broad `["edge"]` invalidate.  
4. Consider mutation disable until bootstrap confirms.
