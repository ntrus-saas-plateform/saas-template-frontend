# 09 — Security and Data Integrity Report

- Backend `@RequireEdgePermissions` on all Product & Market routes.
- Product mutations use `assertProductVerticalAccess` when workspace scoped.
- Market transitions require `platform:commercial:markets:manage`.
- FE permission gates are UX only; BE remains authority.
- Lifecycle and market status cannot be free-form patched — transition endpoints only.
- No secrets in backend list responses for ordinary registry UIs.
