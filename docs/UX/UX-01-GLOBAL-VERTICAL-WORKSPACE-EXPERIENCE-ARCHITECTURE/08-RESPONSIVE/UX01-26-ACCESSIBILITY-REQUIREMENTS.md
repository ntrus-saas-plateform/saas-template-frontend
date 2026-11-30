# UX01-26 — Accessibility Requirements

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Baseline:** UX00-16; A11Y-001/002; RUN-002.  
> **Date:** 2026-11-23

## Intent

Shell meets **WCAG 2.2 Level AA** intent for navigation, dialogs, status, and forms owned by Edge chrome. Page-level module a11y follows the same baseline but is verified per module in UX-02+.

## Shell requirements

| ID | Requirement | UX-00 |
|---|---|---|
| A1 | Skip link to `#main` as first focusable | A11Y-002 |
| A2 | Mobile/nav drawer: focus trap, Esc, restore focus to opener | A11Y-001 |
| A3 | Modals/CMD: same focus discipline | — |
| A4 | Visible focus indicators on interactive chrome | — |
| A5 | `aria-current="page"` on active nav item | NAV |
| A6 | Status chips: text/sr-only label; not color-only | RUN-002 |
| A7 | Switcher: announce pending/failed states | CTX-003 |
| A8 | Confirm dialogs fully keyboard operable | Actions |
| A9 | `prefers-reduced-motion`: disable non-essential motion | — |
| A10 | Hit targets ≥ 24×24 CSS px on touch for primary chrome controls | — |

## Command Menu

- Options exposed to accessibility tree.  
- Typeahead results announced.  
- Disabled/unauthorized items omitted (preferred) or properly `aria-disabled`.

## Notifications

Severity + title available to AT; time as text.

## Verification

| Pass | Status entering UX-02 |
|---|---|
| Code patterns (skip, trap) | May be MITIGATED post-UX-00 |
| Device/AT manual pass | **NOT VERIFIED** (UX-00) |
| axe/CI on shell | Recommended in UX-02 |

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-AX1 | Skip link moves focus to main content. |
| AC-AX2 | Tab cycles inside open drawer only. |
| AC-AX3 | Runtime/lifecycle dots have accessible names. |
| AC-AX4 | Manual keyboard pass for switch → pending → error path. |
