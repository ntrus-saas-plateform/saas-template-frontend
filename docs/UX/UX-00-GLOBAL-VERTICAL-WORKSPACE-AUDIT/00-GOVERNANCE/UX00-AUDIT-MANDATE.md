# UX00 — Audit Mandate

> **Classification:** UX-00 audit evidence (read-only).  
> **Repos:** frontend & backend `feature/console` (ntrus-saas-plateform).  
> **Date:** 2026-11-23

## Mission

Produce a verifiable functional and structural audit of Okapi Edge Global Console and Vertical Workspace so UX-01 can proceed without architectural regression.

## Authorized

- Inspect FE/BE source.
- Create documents only under this UX-00 folder.
- Run non-destructive validation (unit tests).

## Forbidden

- Modify application code, routes, permissions, schemas, migrations, configs, dependencies.
- Commit, push, switch branch, destructive git, DB migrate/reset.
- Start UX-01.
- Claim tests passed without execution.

## Invariants

1. Vertical = Product = Workspace management perimeter.
2. Workspace ≠ Tenant; tenant belongs to one vertical.
3. Domains P5–P12 ownership preserved.
4. Edge = Control Plane; Business Backend = tenant IAM + business logic.
5. Global views supervise; not second sources of truth.
