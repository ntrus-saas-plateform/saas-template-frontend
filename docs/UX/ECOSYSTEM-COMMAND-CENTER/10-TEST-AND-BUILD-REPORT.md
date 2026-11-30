# 10 — Test and Build Report

**Date:** 2026-11-23  
**Branch:** `feature/console`

## Commands and results

| Check | Command | Result |
|-------|---------|--------|
| Ecosystem helpers + dash + nav | `pnpm exec vitest run lib/edge/global-dashboard.test.ts components/edge/global-console/edge-global-dashboard.test.tsx lib/edge/nav-registry.test.ts` | **23 passed** (3 files) |
| FE typecheck | `pnpm exec tsc --noEmit` | **Pass** (exit 0) |
| BE typecheck | `pnpm exec tsc --noEmit -p tsconfig.build.json` | **Pass** (exit 0) |
| FE production build | `pnpm build` | **Pass** (exit 0) — route `○ /edge` present |

## ECO-T acceptance mapping (automated / structural)

| ID | Scenario | Evidence |
|----|----------|----------|
| ECO-T01 | Open `/edge` | Page → `EdgeGlobalDashboard`; title “Ecosystem” |
| ECO-T02 | Global mode | StatusBadge “Global scope”; queries omit verticalId |
| ECO-T03 | Unauthorized domains | Section gates / “No permission” / forbidden metrics |
| ECO-T04–T06 | Portfolio / lifecycle | Verticals + status badges; readiness dimensions not collapsed |
| ECO-T07 | Health | `ecosystemHealthFromOps` + ops overview |
| ECO-T08 | Backend status | Lifecycle ≠ runtime copy + badges |
| ECO-T09 | Tenants | Portfolio analytics KPIs |
| ECO-T10 | Subscriptions | P5 overview |
| ECO-T11 | Financial | Invoice **counts** only; revenue availability; permissions |
| ECO-T12 | Provisioning | P7 stats |
| ECO-T13 | Ops indicators | Ops overview period = snapshot |
| ECO-T14–T16 | Partial / missing / freshness | Unavailable ≠ 0; Data as of / Refresh |
| ECO-T17 | Critical exception / alerts | Attention list + severity |
| ECO-T18 | Recent activity | **Gap** (see 11) |
| ECO-T19 | Work Hub nav | `/edge/work` links + section query |
| ECO-T20–T21 | Product / workspace | Portfolio + workspace overview link |
| ECO-T22 | Financial restriction | Revenue gated; no invented amounts |
| ECO-T23 | Direct URL | EdgeAuthGate + BE AuthZ |
| ECO-T24 | Refresh | `edge-global-dashboard-refresh` |
| ECO-T25 | Global/workspace switch | Banner + separate query keys |
| ECO-T26–T27 | Partial failure / latency | Section-level; core vs secondary |
| ECO-T28–T29 | Responsive / keyboard | DS layout; not formal a11y cert |
| ECO-T30 | Production build | Recorded below |

## Vitest detail

- `global-dashboard.test.ts` — 12 tests (unwrap, parsers, health, nav filter, Unavailable≠0)
- `edge-global-dashboard.test.tsx` — 4 tests (render, Unavailable, Work Hub, revenue honesty)
- `nav-registry.test.ts` — 7 tests (includes Ecosystem group title)

## Finalize stamp (2026-11-23)

All critical automated checks above executed successfully after Ecosystem remediations. No P0/P1 open.
