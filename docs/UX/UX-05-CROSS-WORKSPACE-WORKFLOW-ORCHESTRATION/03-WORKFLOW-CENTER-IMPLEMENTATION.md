# 03 — Workflow Center Implementation

## Surface

`/edge/work?section=workflows` inside Work Hub (`components/edge/cross-workspace/edge-work-hub.tsx`).

## Integrations

| Capability | API |
|------------|-----|
| Instance list | `edgeApi.listWorkflowInstances({ verticalId, status, q })` |
| Stage rail | `edgeApi.listWorkflowSteps(id)` — authoritative statuses only |
| Dead letters | `edgeApi.listWorkflowDeadLetters` |
| Detail | Link → `/edge/provisioning/workflows/[id]` |
| Full studio | Link → `/edge/provisioning/workflows` |

## Dual-mode

BE filters instances with:

`product_id IN (SELECT id FROM edge_products WHERE vertical_id = :verticalId)`

Omit `verticalId` for platform-wide Global Console lists.

## Notes

- No fabricated progress %.
- Stage tones derived from step `status` (`workflowStageTone`).
- Definition editor / workers remain in P7 studio (not duplicated).
- Finalize lock 2026-11-23: dual-mode `verticalId` + hub section validated (see `08`).
