# UX01-03 — Interaction Model

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Global ↔ Workspace interaction

```
┌─────────────────┐     activate      ┌──────────────────────┐
│  Global Console │ ───────────────► │  Vertical Workspace  │
│  mode=global    │ ◄─────────────── │  mode=workspace      │
└─────────────────┘   exit/revoke      └──────────────────────┘
         │                                      │
         │ supervise (read / platform mutate)   │ manage (vertical mutate)
         ▼                                      ▼
   Cross-vertical views                   Scoped domain modules
```

## Entry / exit rules

| Action | Result |
|---|---|
| Login success | Prefer Global mode unless server already has confirmed active vertical |
| Choose vertical + switch | Pending → Confirmed workspace mode (see UX01-16) |
| Exit workspace / revoke | Global mode; clear workspace chrome |
| Failed switch | Remain on last confirmed; show error; no optimistic mode flip |

## Selection patterns

- Lists: filter → select row → detail route.  
- Detail: tabs for related domains with clear SoT labels.  
- Cross-links: “Open in Billing” is navigation, not ownership transfer.

## Mutation patterns

1. Permission gate (registry)  
2. Scope gate (mode + activeVerticalId)  
3. Optional confirmation  
4. Optimistic UI only when rollback is defined  
5. Audit requirement flag when P12-relevant  

## Consistency with Command Menu

CMD is a **projection** of the registry + contextual actions — not a second IA.

