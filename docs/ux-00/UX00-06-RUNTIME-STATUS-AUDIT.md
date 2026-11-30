# UX00-06 — Runtime Status Audit

**Files:**  
`components/edge/status/runtime-status.tsx`  
`types/edge-runtime-status.ts`  
`saas-templates-backend/.../runtime-status.controller.ts`  
`.../runtime-status.use-case.ts`

## 1. What the system actually measures

Backend probes:

1. **Business backend** — `GET /control/v1/health` (transport + body status).
2. **Per vertical** — provisioned BB tenant refs → `GET /control/v1/tenants/:id/state` (HTTP 200 ⇒ reachable).

UI collapses this to:

- unknown / error / reachable boolean
- text labels `UP` / state / `N/A` / `…`

## 2. Semantic separation (spec vs actual)

| Concept | Represented? |
|---|---|
| Service availability (BB) | Partially — UP/DEGRADED/DOWN/UNCONFIGURED |
| Network connectivity | Implicit in reachable |
| Application health | Only if health body maps DEGRADED |
| Readiness (product) | **No** — separate `/edge/readiness` & provisioning readiness |
| Provisioning status | **No** |
| Commercial status | **No** |
| Tenant status | Vertical probe uses a tenant ref but UI does not show tenant lifecycle |
| Workspace status | Switcher lifecycle dot is **vertical.status**, separate from runtime dot |

**Risk:** Operators may read a green runtime light as “workspace healthy / commercially active / provisioned”.

## 3. Scope

| Indicator | Scope |
|---|---|
| `BusinessBackendStatusChip` | Global BB |
| `RuntimeStatusDot` without id | Global BB (same resolve path) |
| `RuntimeStatusDot` with `verticalId` | That vertical’s runtime probe |
| Report payload | All non-archived verticals (limit 100) |

## 4. Permissions & confidentiality

- Endpoint requires `workspace:read`.
- Response includes `businessBackend.url` (internal control base URL).
- Tooltip concatenates `bb.url` into `title` / `sr-only` text → **any user who can see the chip can read the URL** (hover / screen reader).
- Vertical payloads include `tenantRef`, `detail`, latency.

**Priority issue:** UX00-RUN-001 — redact or permission-gate infrastructure fields in API and UI.

## 5. Queries & performance

| Topic | Finding |
|---|---|
| Query key | `["edge","runtime-status"]` — shared |
| Polling | `refetchInterval: 10_000` |
| staleTime | 5_000 |
| retry | false |
| Tab inactive | Default React Query behavior (still polls unless configured otherwise — **not** disabled via `refetchIntervalInBackground: false` explicitly in this file) |
| Duplicate hooks | Each `RuntimeStatusDot` calls `useRuntimeStatus()` — **same key ⇒ shared cache**, multiple observers OK |
| Switcher list | One dot per visible workspace row → N observers, 1 network query |
| Shell blocking | No — independent of bootstrap gate |

Unit tests exist: `runtime-status.test.tsx` (not re-executed in this audit pass — **do not claim green** without run).

## 6. UX states

| State | Presentation |
|---|---|
| Loading | Gray / `…` / “Vérification…” |
| Error | Gray unknown + “Statut indisponible…” |
| Missing vertical in report | `?` |
| Reachable | Green blink (`alert-dot`) |
| Unreachable | Red blink |

Unknown is **not** painted as operational — good.

## 7. Recommendations

1. Split semantics: Connectivity vs App health vs Lifecycle (separate indicators or labeled composite).
2. Gate `url` / `tenantRef` behind elevated permission or omit from FE DTO.
3. Consider `refetchIntervalInBackground: false` and longer interval when many clients.
4. Do not place runtime dots next to lifecycle dots without legend.
5. Deep-link ops health / alerts to scoped resources (related topbar issue).
