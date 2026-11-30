# 06 — Permissions and Security

| Operation | Permission |
|-----------|------------|
| Read directory / 360 | `platform:sales:accounts:read` |
| Create | `platform:sales:accounts:create` |
| Update / ownership field | `platform:sales:accounts:update` |
| Merge | `platform:sales:accounts:merge` |
| Contacts read | `platform:sales:contacts:read` |
| Contacts manage | `platform:sales:contacts:manage` |

## Isolation (P0 remediation)

When `x-edge-workspace-session` is present:

- List/create/duplicates force session `verticalId`.
- Get/update/timeline return **not found** if account.verticalId ≠ session vertical.
- Mismatched client `verticalId` → `403 Forbidden`.

Hiding UI is not security; BE AuthZ + scope remain authoritative.
