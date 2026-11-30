# UX00 — Scope and Method

> **Classification:** UX-00 audit evidence (read-only).  
> **Repos:** frontend & backend `feature/console` (ntrus-saas-plateform).  
> **Date:** 2026-11-23

## In scope

- Shell: edge-shell, edge-top-bar, workspace-switcher, edge-command-menu, runtime-status
- Providers: edge-session, edge-platform
- lib/edge/permissions.ts; app/(edge-console)/layout.tsx
- All 59 edge page.tsx routes; BFF edge-bootstrap/auth/backend
- CP EdgeModule: workspaces, administrators, runtime-status, domain modules P5–P12

## Out of scope

- ERP OrgSwitcher; BB tenant IAM UX; UX-01 implementation
- Full live-lab E2E of all journeys (marked NOT VERIFIED when infra unavailable)

## Method

Repo discovery → static inspection with citations → FE→BFF→CP traces → claim classes → non-destructive tests → issue register.

## Dirty trees at audit start (not UX-00 artifacts)

- Frontend: 49 porcelain paths
- Backend: 22 porcelain paths

Prior notes under docs/ux-00/ are superseded by this tree.
