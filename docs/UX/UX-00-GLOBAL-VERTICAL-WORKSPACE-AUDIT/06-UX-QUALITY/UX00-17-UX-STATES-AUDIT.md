# UX00-17 — UX States Audit

> Shell + critical chrome. Per-page exhaustiveness: **PARTIALLY CONFIRMED**.

| State | Shell / chrome behavior | Class |
|---|---|---|
| Initial loading | AuthGate “Checking/Loading Edge…” | CONFIRMED |
| Background refresh | RQ staleTime/refetch on bootstrap/runtime | CONFIRMED |
| Empty workspace | Workspace pages EdgeEmptyState; switcher → verticals | CONFIRMED |
| No permission | EdgeForbiddenState on many pages; nav often still visible | CONFIRMED uneven |
| Not found | Detail pages vary | PARTIAL |
| API unavailable | EdgeErrorState + retry patterns | PARTIAL |
| Partial failure | Module-dependent | NOT VERIFIED |
| Stale data | Risk after switch (CTX-002) | CONFIRMED risk |
| Pending action | Switcher pending only | CONFIRMED |
| Action success/fail | Toasts module-dependent; switch fail silent | PARTIAL |
| Session expired | AuthGate sign-in card | CONFIRMED |
| Context switching | No global transition overlay | CONFIRMED gap |
| Workspace unavailable | Empty states | PARTIAL |
| Runtime degraded | Red/gray dots; unknown ≠ operational | CONFIRMED |
