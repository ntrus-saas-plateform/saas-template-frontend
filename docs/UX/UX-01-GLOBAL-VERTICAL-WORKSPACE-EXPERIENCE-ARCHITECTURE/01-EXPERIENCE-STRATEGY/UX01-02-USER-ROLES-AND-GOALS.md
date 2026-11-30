# UX01-02 — User Roles and Goals

> **Classification:** UX-01 target experience architecture (design / specification).  
> **Status:** DESIGN — not an implementation mandate.  
> **Baseline:** UX-00 audit (`feature/console`, 2026-11-23) + post-audit Wave 0–4 remediations where noted.  
> **Date:** 2026-11-23  
> **Constraint:** No application code, routes, endpoints, or components are created by this phase.

## Rule

Personas are **functional roles** grounded in Edge permission vocabulary and documented modules (administrators, workspace membership, effective-permissions bootstrap).  
**Do not invent** buyer/marketing personas without code/doc evidence.

## Role inventory (evidence-backed)

| Role id | Evidence basis | Typical goals |
|---|---|---|
| `platform_operator` | Global Platform nav; backends; verticals studio; ops | Portfolio health, BB registry, platform incidents |
| `platform_admin` | `/edge/administrators`, security, audit (P12) | Grant access, review audit, security posture |
| `workspace_operator` | Workspace membership + vertical-scoped modules | Day-to-day tenant/sub/billing/provisioning in one vertical |
| `workspace_admin` | Workspace administration / memberships APIs | Workspace config, membership, local security |
| `commercial_operator` | Commercial / sales / acquisition modules | Plans, offers, pipeline, acquisition |
| `billing_operator` | Billing / portal modules (P6) | Invoices, payments, reconciliation views |
| `provisioning_operator` | Provisioning studios + modules (P7) | Requests, workflows, readiness, evidence |
| `revenue_analyst` | Revenue module (P11) read-mostly | MRR/ARR/trends where meaningful — never ledger SoT |
| `auditor` | Audit routes | Evidence trails; read-only |

Roles may combine via permission bags. Exact Keycloak/Edge code names remain backend SoT — UI uses **capability checks**, not hard-coded persona labels in chrome.

## Goals by mode

### Global Console

- See portfolio of verticals and their lifecycle.  
- Supervise cross-vertical tenants, subscriptions, billing **without** pretending to be the vertical’s management desk.  
- Operate platform provisioning control plane, governance, security.  
- Jump into a workspace deliberately.

### Vertical Workspace

- Run the vertical as a SaaS product: customers → tenants → subscriptions → billing → provisioning → ops.  
- Configure workspace administration and review scoped audit.  
- Never manage Tenant IAM (Business Backend).

## Anti-goals

- Silent vertical activation.  
- Using Revenue or Ops as financial SoT.  
- Global mutations that bypass vertical ownership without explicit platform authority.

