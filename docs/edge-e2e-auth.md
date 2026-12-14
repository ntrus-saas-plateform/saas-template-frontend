# Edge Playwright authenticated scenarios

Authenticated scenarios require an existing, authorized Keycloak administrator account and corresponding IAM permissions in the target environment. This repository no longer provisions demo users, roles, or tenant records for e2e runs.

Set credentials through the local environment when running the authenticated suite:

```bash
EDGE_E2E_AUTH=1 \
EDGE_E2E_USERNAME=<authorized-user> \
EDGE_E2E_PASSWORD=<local-secret> \
pnpm test:e2e:marketing:auth
```

`EDGE_E2E_STORAGE_STATE` can point to a Playwright storage state file (default: `e2e/.auth/edge-user.json`). Set `PLAYWRIGHT_SKIP_WEBSERVER=1` if the app is already running.

The auth setup flow logs in through `/api/edge-auth/login` and writes the storage state. CSRF contract tests run without authentication. Authenticated tests are skipped unless `EDGE_E2E_AUTH` is enabled and credentials are configured. Never create a fake session cookie or commit credentials.
