# UX-00 Remediation Log

**Date:** 2026-11-23 · **Branch:** `feature/console`

## This pass

| Problem | Root cause | Solution | Files |
|---|---|---|---|
| Duplicate Platform + Workspace destinations | Same hrefs listed in both chrome trees | Filter Platform items by `workspaceManagedHrefs` when `chromeMode=workspace` | `edge-shell.tsx`, `edge-command-menu.tsx`, `nav-registry.ts` |
| Provisioning IA sprawl | Single group with 15 peers | Split into Provisioning / Infra / Activation | `nav-registry.ts` |
| Markets/Verticals mixed into Governance | Unclear IA | Group “Portfolio & backends”; Governance = admins/security/audit | `nav-registry.ts` |
| Switch on prefixed deep link dumped to landing only | Route policy treated all prefixes as incompatible without remap | Parse prefix → `resolveWorkspacePrefixedTarget(newVertical)` | `edge-platform-provider.tsx` |
| Console crash → blank | No segment error UI | Add `error.tsx` boundary | `app/(edge-console)/error.tsx` |
| Workspaces API guard ambiguity | Optional vs required session unclear | Document intentional **no** OptionalWorkspaceGuard | `workspaces.controller.ts` |

## Prior wave (already in tree; re-verified)

| Area | Files |
|---|---|
| Context atomicity / exit / cache | `edge-platform-provider.tsx` |
| Dual mode banner | `edge-context-mode-banner.tsx`, `edge-studio-shell.tsx` |
| Deep-link aliases D-03 | `app/.../workspaces/[verticalId]/[[...slug]]/page.tsx`, `workspace-route-policy.ts` |
| Alert deep links | `alert-deep-link.ts`, `edge-top-bar.tsx` |
| Runtime redaction + poll pause | `runtime-status.tsx` + BE DTO |
| OptionalWorkspaceGuard hybrids | BE controllers incl. admins/security/authz/catalog/verticals |

## Intentionally not changed

- Full rewrite to `/edge/workspaces/[id]/…` as sole URL SoT (D-03 phased aliases only).
- Tenant IAM in Edge (out of scope).
- Invented metrics / mock APIs.
