# 13 — Remaining Gaps and Dependencies

| ID | Gap | Severity | Owner |
|----|-----|----------|-------|
| PM-G02 | Rich evidence workflow (upload/viewer beyond sourceRef string) | P2 | Governance |
| PM-G03 | Server-side product status distribution aggregates | P3 | Catalog API |
| PM-G04 | Generated OpenAPI→TS shared client | P3 | Platform contracts |
| PM-G05 | Full live E2E scenarios 1–30 dual-cred | P3 | QA (`EDGE_E2E_AUTH`) |
| PM-G06 | Formal WCAG audit | P3 | UX QA |
| PM-G07 | Capability dependency conflict UX completeness | P2 | Studio |
| PM-G08 | Live connectivity diagnostics embedded in BB registry (delegated to Product Control) | P2 | Product Control |
| PM-G09 | Migration 152 must be applied on each environment | Ops | DB migrate |
| PM-G10 | Configurable mandatory dimension catalog (currently fixed trio) | P3 | Product & Market |

**Closed this wave:**
- PM-G01 Product×Market readiness aggregate / matrix with mandatory blockers
- Product version lifecycle transition API + FE (unstuck DRAFT→VALIDATED path)
- G11 badge no longer invents PASS from beachhead product codes
- Backend registry create defaults to REGISTERED (not forced ACTIVE)
- Default readiness profile seed (`153_edge_readiness_profile_default.sql`)

No P0 integrity/security blockers remaining after remediations.
