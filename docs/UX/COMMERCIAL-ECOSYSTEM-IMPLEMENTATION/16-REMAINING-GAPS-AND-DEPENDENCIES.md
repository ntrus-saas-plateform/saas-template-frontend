# 16 — Remaining Gaps and Dependencies

| ID | Gap | Severity | Owner |
|----|-----|----------|-------|
| CE-G01 | Per-product commercial profile drill-down matrix (offers × markets × readiness) beyond overview KPIs | P2 | Commercial FE+BE query |
| CE-G02 | Weighted pipeline / aging / stalled-deal intelligence charts from Sales analytics | P2 | Sales |
| CE-G03 | Deduplicated cross-domain funnel with stage conversion + correlation IDs | P2 | Workflow + read models |
| CE-G04 | Forecast vs actual / commercial targets embedded in CE (consume Revenue, no dual store) | P3 | Revenue + CE |
| CE-G05 | Full live dual-cred E2E scenarios 1–40 | P3 | QA (`EDGE_E2E_AUTH`) |
| CE-G06 | Generated OpenAPI→TS shared client | P3 | Platform contracts |
| CE-G07 | Formal WCAG audit | P3 | UX QA |
| CE-G08 | Agreement acceptance evidence timeline widget inside CE (today: owning domain pages) | P2 | Sales/Acquisition UI |
| CE-G09 | Handoff failure recovery console actions (idempotent only) in Work Hub deep-links | P2 | UX-05 / Workflow |
| CE-G10 | Trusted FX source for cross-currency comparison | P3 | Revenue / Treasury dependency |

## Closed this wave

- CE supervision center on `/edge/commercial` (default tab)
- Honest Unavailable semantics; pipeline ≠ revenue
- Cross-domain overview aggregation without shadow ledgers
- Permission-aware partial failure isolation
- Helper unit tests for catalog parse / metric honesty

## Product & Market residuals (non-blocking for CE)

See `docs/UX/PRODUCT-MARKET-IMPLEMENTATION/13-REMAINING-GAPS-AND-DEPENDENCIES.md` (PM-G02+). P0 PM gaps closed.

**No P0 commercial integrity / financial-truth / AuthZ blockers remaining for supervision acceptance.**
