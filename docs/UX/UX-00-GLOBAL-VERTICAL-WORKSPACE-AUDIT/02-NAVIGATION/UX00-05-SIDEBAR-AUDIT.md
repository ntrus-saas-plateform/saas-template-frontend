# UX00-05 — Sidebar Audit

> **Classification:** UX-00 audit evidence (read-only).  
> **Evidence:** `[frontend] components/edge/edge-shell.tsx` NAV_GROUPS L68–207, workspaceNav L209–237, itemIsActive L239–242, EdgeSidebarNav L361+, mobile drawer L518+.

## Groups (CONFIRMED)

**Platform:** Portfolio, Catalog, Commercial, Marketing, Sales, Acquisition*, Revenue*, Subscriptions, Billing  

**Tenants:** Operations*, Tenant Management, Provisioning Ops  

**Provisioning (14):** Registry, Placement & Capacity, Workflows, BB Product Control, Infrastructure & DB, Configuration, Experience, Readiness, Lifecycle, Onboarding, Reconciliation, Connectivity Agents, Certification, Evidence Viewer  

**Governance:** Markets, Market readiness, Verticals studio, Business Backends, Administrators, Security, Audit  

**Workspace** (if `hasWorkspace`): Overview, Products*, Commercial*, Configuration, Administration, Security  

\* Permission-gated or requires `activeVerticalId`.

`hasWorkspace = Boolean(activeVerticalId) || workspaces.length > 0` (L429).

## Per-entry audit themes

| Theme | Finding | Class |
|---|---|---|
| Duplicates | Commercial & Security → same href as Platform/Governance | CONFIRMED |
| Active conflicts | Prefix `itemIsActive`; accordion first-group wins | CONFIRMED |
| Ops placement | P9 under Tenants | CONFIRMED |
| Provisioning density | 14 top-level; cluster candidates = Registry / Runtime / Lifecycle / Evidence | CONFIRMED responsibilities differ — do not merge blindly |
| Keycloak | Route exists; **not** in sidebar | CONFIRMED orphan |
| Permissions | Only Acquisition/Revenue/Operations gated in nav | CONFIRMED |
| Accordion | One open section; activeCount badge when collapsed | CONFIRMED |

## Mobile

Drawer with overlay, Escape, `role=dialog`. Focus trap **NOT FOUND**. Device tests **NOT VERIFIED**.
