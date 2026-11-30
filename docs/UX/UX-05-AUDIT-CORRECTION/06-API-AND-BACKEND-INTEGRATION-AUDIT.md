# 06 — API and Backend Integration Audit

| Feature | Endpoint/contract | Backend owner | Authorization | Idempotency | Integration status |
|---------|-------------------|---------------|---------------|-------------|-------------------|
| Workflow instances | GET `/workflows?verticalId` | P7 | workflow:read | n/a list | COMPLETE |
| Steps / history / DLQ | GET steps/history/dead-letters | P7 | workflow:read | n/a | COMPLETE |
| Retry | POST `/workflows/:id/retry` | P7 | workflow:retry | engine | COMPLETE |
| WF tasks + assign/approve | `/workflow-tasks*` | P7 | task perms | engine | COMPLETE |
| Ops tasks | GET `/operations/tasks?verticalId` | P9 | tasks:read | n/a | COMPLETE |
| Ops changes | GET/POST approve\|reject | P9 | changes:* | SoD | COMPLETE |
| Recovery | GET `/operations/recovery?verticalId` | P9 | recovery:read | n/a | COMPLETE |
| Ops exceptions | GET/POST + flag-expired | P9 | risks:* | n/a | COMPLETE (vertical_id) |
| Alerts + ack | GET/POST acknowledge | P9 | alerts:* | n/a | COMPLETE |
| Deliveries | GET notifications?verticalId | P9 | notifications:read | n/a | COMPLETE |
| Sub approvals | GET approvals?verticalId | P5 | manage_approvals | SoD | COMPLETE |
| Sales approvals | GET/POST decision | Sales | governance:manage | SoD | COMPLETE (no vertical filter) |
| TM exceptions | GET?verticalId | P8 | exception:request | SoD approve | COMPLETE |
| Recon exceptions | billing recon | P6 | recon execute/resolve | n/a | COMPLETE (global) |
| Audit | GET audit?verticalId | P12 | audit:read | n/a | COMPLETE |
| Saga inspect API | — | P7 | — | — | BLOCKED BY BACKEND |
| Identity mark-read | users/me/notifications | Identity | — | — | NOT APPLICABLE (separate SoT) |

## Cache / mutation notes

- Keys include `activeVerticalId` + filters/offset.
- Mutations invalidate matching Work Hub query prefixes.
- No optimistic “approved” without BE response.
