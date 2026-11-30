# 09 — Remaining Gaps and Recommendations

| Priority | Gap | Dependency | Recommendation |
|----------|-----|------------|----------------|
| P2 | Billing recon runs / exceptions body filter | Provider-level tables (no vertical column) | Keep platform-wide; cache keys already partitioned |
| P2 | Playwright dual-workspace E2E (full switch) | Auth fixtures (`EDGE_E2E_AUTH`) | Extend `e2e/edge-workspace-isolation.spec.ts` |
| P3 | Workflows A–F automation | Multi-domain E2E | Incremental |
| P3 | Formal a11y certification | Manual / axe CI | Separate quality gate |
| P3 | `pnpm lint` pre-existing failures | Repo-wide ESLint debt | Separate cleanup |
| P3 | Commission plan list endpoint | Placeholder / unscoped | Product decision + dual-mode when shipped |

## Closed in finalize / follow-on

| Gap | Resolution |
|-----|------------|
| Billing disputes unscoped | BE+FE `verticalId` via billing account → commercial account |
| Duplicate `ws-customers` / `ws-sales` href | Distinct `?section=accounts` / `?section=pipeline` + `isNavHrefActive` |
| Business alerts/reports repo body filter | Migration `149` + repo/use-case dual-mode; FE already passed param |
| Workspace isolation E2E scaffold | `e2e/edge-workspace-isolation.spec.ts` (auth-gated deep assert) |

Do not mark deferred full E2E/a11y/lint-debt items as completed product gaps.
