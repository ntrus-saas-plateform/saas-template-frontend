# 08 — Security and Global Scope Validation

## Shell hierarchy (preserved)

`EdgeSessionProvider → EdgePlatformProvider → EdgeAuthGate → EdgeShell → EdgeGlobalDashboard`

Route `/edge` remains Global Console destination. No ERP shell / OrgSwitcher.

## Global scope enforcement

| Control | Behavior |
|---------|----------|
| Query keys | `["edge","global-dashboard",…]` — no `activeVerticalId` |
| API calls | Overview/list endpoints invoked **without** workspace vertical filter |
| chromeMode workspace | Banner: metrics remain ecosystem-wide; link to `/edge/workspace` |
| Provider sync | Existing EdgePlatformProvider workspace switch semantics |
| Stale workspace data | Separate query namespaces from workspace modules |

## Permission gates (FE)

Each section enabled only when `hasAnyEdgePermission` matches domain permissions (see metric catalog in 04). Empty permission set treated as permissive until bootstrap loads (known console pattern).

## Backend authority

Authorization remains on Edge controllers (`@RequireEdgePermissions`). FE gates are UX only.

## Sensitive data

| Class | Ecosystem handling |
|-------|--------------------|
| Secrets / tokens / credentials | Not displayed |
| Financial amounts | Not rolled up; revenue shows availability |
| Customer PII | Not listed on landing (counts only) |
| Security audit detail | Not mirrored as activity feed |
| Infrastructure URLs | Not exposed |

## Exception permission correction

FE previously referenced nonexistent `platform:operations:exceptions:read`. Corrected to `platform:operations:risks:read` to match `GET edge/operations/exceptions`.
