# UX00-19 — Vertical Workspace Audit

> **Classification:** UX-00 audit evidence (read-only).  
> **Date:** 2026-11-23

## Definition (mandate)

Vertical = Product = workspace management perimeter. Workspace ≠ tenant. Workspace must be the full SaaS management environment for that vertical when modules exist.

## Workspace chrome today (CONFIRMED)

Section appears when `hasWorkspace = Boolean(activeVerticalId) || workspaces.length > 0`  
(`[frontend] edge-shell.tsx` ~L429).

Items: Overview, Products (if activeVerticalId), Commercial (→ `/edge/commercial`), Configuration, Administration, Security (→ `/edge/security`).

## Capability classification

| Capability | Status | Evidence |
|---|---|---|
| Overview | **Partial** | `/edge/workspace` shows vertical meta + links |
| Customer & Account | **Partial / misplaced** | Via Platform Sales — not workspace-scoped nav |
| Commercial Management | **Duplicated** | Workspace Commercial = Platform Commercial URL |
| Plans & Offers / Pricing | **Partial / misplaced** | `/edge/commercial` |
| Acquisition | **Partial / misplaced** | `/edge/acquisition` Platform only |
| Sales | **Partial / misplaced** | `/edge/sales` |
| Tenant Management | **Partial / misplaced** | `/edge/tenants` with `activeVerticalId` filter; not under Workspace group |
| Subscriptions / renewals / entitlements | **Partial / misplaced** | Platform Subscriptions |
| Billing & financial ops | **Partial / misplaced** | Platform Billing |
| Provisioning & activation | **Partial / misplaced** | Provisioning mega-group (global IA) |
| Product configuration | **Partial** | Workspace config + provisioning/configuration module |
| Runtime & operations | **Partial** | Dots + Platform Operations |
| Revenue Intelligence | **Partial / misplaced** | `/edge/revenue` |
| Workspace Administration | **Partial** | `/edge/workspace/administration` stub-ish |
| Workspace Security | **Duplicated** | Same as Governance Security |
| Workspace Audit | **Absent as nav** | Global `/edge/audit` only |

## Verdict

**CONFIRMED:** Vertical workspace is **not** yet a complete management environment. Most SaaS lifecycle modules exist as **Platform** routes optionally filtered by active vertical. Workspace nav creates a **false sense of dedicated surfaces** for Commercial and Security.
