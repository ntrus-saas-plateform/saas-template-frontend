# 05 — Ecosystem Health and Operational Intelligence

## Health model

Derived by `ecosystemHealthFromOps`:

| Inputs | Outcome |
|--------|---------|
| availability UNAVAILABLE or majorIncidents > 0 | danger — “Major degradation” |
| PARTIAL, open incidents, or active alerts | warning — alert/incident phrasing |
| HEALTHY / OK and no alert/incident pressure | success — “All systems nominal” |
| Else | neutral — “Status unknown” |

**Never** infer healthy solely because a UI request succeeded.

## Dimensions kept separate

| Dimension | Surface |
|-----------|---------|
| Platform availability | Ops overview |
| Alerts / incidents | Ops overview + Attention list |
| Business Backend runtime | Runtime status (`CONNECTED` etc.) |
| Backend registry lifecycle | `lifecycleStatus` histogram — registration ≠ connectivity |
| Vertical lifecycle | Status badges on portfolio |
| Commercial readiness | Not collapsed into health |
| Catalog publication | Separate product count |

## Attention center

- Operational alerts (sample ≤ 6) with severity text + deep link via `resolveOperationalAlertHref`.
- Work Hub counters for open workflow tasks and open exceptions.
- Header CTA to Operations / Work Hub.

Acknowledge / resolve / retry actions are **not** owned here — navigate to owning modules.

## Operational intelligence limits

- No second observability stack.
- Alerts poll every 60s; runtime every 15s; no aggressive multi-domain polling.
- Trends/time-series charts omitted until authoritative series exist for Global Console landing.
