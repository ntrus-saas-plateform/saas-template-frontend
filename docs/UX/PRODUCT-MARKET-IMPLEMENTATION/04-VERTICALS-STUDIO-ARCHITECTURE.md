# 04 — Verticals Studio Architecture

## Role

Verticals Studio configures and governs the **workspace identity** for a product perimeter — not a second catalog.

## Capabilities (existing)

- Registry list / create / search / status filter
- Detail lifecycle (activate, suspend, reinstate, deactivate, deprecate, retire, archive)
- Memberships
- Configuration draft / validate / activate / history
- Products under vertical (`/edge/verticals/[id]/products`)

## Configuration vs tenant config

Workspace configuration APIs on verticals are platform product configuration. Tenant-specific configuration remains provisioning/tenant domains.
