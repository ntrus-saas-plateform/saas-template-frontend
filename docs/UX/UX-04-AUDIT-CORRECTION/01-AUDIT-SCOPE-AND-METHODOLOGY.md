# 01 — Audit Scope and Methodology

## Repositories

| Repo | Path | Branch | Remote tracking |
|------|------|--------|-----------------|
| Frontend | `saas-template-frontend` | `feature/console` | `origin/feature/console` |
| Backend | `saas-templates-backend` | `feature/console` | `origin/feature/console` |

## Git status (audit start)

- FE: dirty working tree with prior UX-00→04 work (modified + untracked `docs/UX/`, workspace/global console, DS). **Preserved — no reset/discard.**
- BE: dirty with verticalId scoping + related Edge controllers. **Preserved.**

## Scope

Post-implementation audit of UX-04 Vertical/Product Workspace against the mandate (identity, isolation, modules, workflows, Global/Workspace boundary, UX-02 reuse, security, engineering, validation).

## Methodology

1. Inventory actual FE/BE source (not prior docs alone).
2. Trace switch lifecycle, `chromeMode`, query keys, API `verticalId` dual-mode.
3. Confirm defects with file evidence; classify severity.
4. Remediate P0/P1 safely in-place; add regression tests.
5. Execute `tsc`, vitest, production build; document residual gaps honestly.

## Limitations

- Full Playwright E2E dual-workspace not executed (auth fixtures).
- Workflows A–F not fully automated end-to-end against live backends.
- Formal WCAG certification not claimed.
- Browser visual pass was secondary to code/test evidence in this run.
