# 08 — UX and Accessibility Audit

## UX-02 / shell reuse

- Work Hub uses `EdgeStudioShell` section param, shared states (`EdgeLoadingState` / `Empty` / `Error` / `Forbidden`), `StatusBadge`, field controls, DS spacing tokens.
- No parallel shell or design system.

## Interaction quality

- Loading / empty / error / forbidden present on primary queues.
- Destructive/sensitive: approve/reject/retry/claim/ack require permissions; errors surface.
- Pagination on workflow instances (offset).
- Journey templates explicitly non-orchestrating.

## Accessibility practices

- Search region labels, table captions on key tables, inspector `role="region"`, section `data-testid`s for E2E.
- Keyboard: native controls + links; no custom traps introduced.

## Not claimed

- Formal WCAG 2.2 AA certification.
- Full responsive matrix automation (manual / smoke only).

## Corrections this audit

- Claim / Acknowledge controls with pending disabled state.
- Workflow pagination controls labeled via test id.
- Error states for assign/ack mutations.
