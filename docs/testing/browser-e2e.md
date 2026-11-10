# Isolated browser E2E tests

The authentication/eDVIR browser suite runs only against local services and a fresh MongoDB Memory Server instance. It does not read or use a configured `MONGODB_URI`, Vercel URL, Render URL, or user-supplied account credentials.

## Prerequisites

- Node.js and the npm dependencies installed in `backend` and `frontend`.
- Microsoft Edge installed locally. Browser selection is pinned to the `msedge` channel; there is no Chromium fallback.

- Set the required Edge channel before running the suite:

  ```powershell
  $env:FI360_E2E_BROWSER_CHANNEL = "msedge"
  ```

- Do not set `MONGODB_URI` or `NEXT_PUBLIC_API_URL` in the shell that launches the suite. The runner rejects either variable rather than risking a production or other non-test connection.

## Run

From the repository root in PowerShell:

```powershell
npm.cmd --prefix backend run test:browser:e2e:memory
```

To run the frontend unit/integration suite followed by the isolated browser suite:

```powershell
$env:NEXT_PUBLIC_API_URL = $null
$env:NEXT_PUBLIC_FI360_DEPLOYMENT_ENV = $null
$env:NEXT_PUBLIC_PRODUCTION_API_URL = $null
$env:NEXT_PUBLIC_STAGING_API_URL = $null
$env:MONGODB_URI = $null
$env:FI360_E2E_BROWSER_CHANNEL = "msedge"
npm.cmd --prefix frontend run test:all
```

`test:all` runs Vitest first and starts the browser E2E runner only if it passes. Vitest uses a fixed loopback API URL; the E2E runner rejects ambient API/database URLs and supplies its own isolated loopback API URL.

The runner creates a new MongoDB 7.0.14 memory server bound to `127.0.0.1`, validates the generated URI against the fixed `fi360_browser_e2e_test` database name, confirms the collections are empty, and only then creates E2E fixtures. It starts the backend and frontend on available loopback ports and passes the frontend an explicit local API URL. All services are stopped and the in-memory database is discarded when Playwright exits.

The runner generates three disposable accounts (Driver A, Driver B, and Fleet Manager) with random credentials at runtime. Their credentials are passed only to the fixture and Playwright child processes; they are not saved to files or printed. Fixtures use E2E-labeled organizations, vehicles, inspections, and a separate foreign-organization sentinel. No operational account or production record is used.

The runner refuses production `NODE_ENV`, ambient database/API URL variables, a non-loopback or unexpected database URI, or a non-empty fresh database. It performs no database drop or destructive cleanup. `npm run test:browser:e2e:memory` in the backend is the underlying runner; `npm run test:e2e` in the frontend delegates to it.

## Coverage and evidence

The Playwright suite uses independent browser contexts for Driver A, Driver B, and Fleet Manager, plus a separate two-tab shared-cookie scenario. It covers driver inspection submission/history and identity, direct API authorization and tenant scoping, manager access, refresh/re-authentication, cross-tab account switching, stale protected display, and the defect → work order → repair completion → authorized clearance → dispatch workflow against disposable fixtures.

Test output uses the list and HTML reporters. Failure screenshots and traces are written under `frontend/test-results` and `frontend/playwright-report`; video recording is disabled to avoid an unnecessary FFmpeg runtime. Those directories are ignored by Git. Test attachments record browser console errors and API failure paths/statuses without request bodies, cookies, or credentials. The generated credentials are short-lived and the database is discarded after the run.
