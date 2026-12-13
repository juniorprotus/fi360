# FI360 – Tasks & Progress

## Brand Identity & Visual Assets
- [x] Processed official transparent high-resolution FI360 logo (`frontend/public/logo.png`, `frontend/public/fi360-logo.png`).
- [x] Generated multi-resolution `favicon.ico` (16x16, 32x32, 48x48) in `frontend/public` and `frontend/src/app`.
- [x] Generated high-res app icons (`icon.png`, `icon-192.png`, `icon-512.png`) and Apple Touch Icon (`apple-icon.png`).
- [x] Configured Next.js App Router metadata with icon paths and `manifest.json`.
- [x] Integrated official logo and app icon across key navigation and layout components:
  - Sidebar (`frontend/src/components/layout/Sidebar.tsx`)
  - Topbar (`frontend/src/components/layout/Topbar.tsx`)
  - Header (`frontend/src/components/layout/Header.tsx`)
  - Landing Page Navbar, Hero Showcase, and Footer (`frontend/src/app/page.tsx`)
  - Login Page (`frontend/src/app/(auth)/login/page.tsx`)
  - Registration Page (`frontend/src/app/(auth)/register/page.tsx`)
- [x] Verified full production build with Turbopack (29 routes static compilation passed).

## Dark Theme Color Palette Integration
- [x] Extracted exact hex values from user color palette swatch:
  - Base Background: `#272829` (Deep Charcoal Canvas)
  - Secondary / Borders: `#61677A` (Cool Steel Slate Blue-Gray)
  - Primary / Body Text: `#D8D9DA` (Platinum Silver)
  - Accents & Highlights: `#FFF6E0` (Warm Cream / Ivory)
- [x] Configured CSS variables and Tailwind v4 `@theme` mappings in [globals.css](file:///c:/Users/HP/OneDrive/Documents/FI360%20II/frontend/src/app/globals.css).
- [x] Retained default light mode slate scale while overriding `.dark` tokens across canvas, surfaces, borders, text, and active elements.
- [x] Verified with Turbopack production build (`next build` succeeded with 0 errors across 29 routes).

## Commercial Landing Page Redesign
- [x] Implemented mature B2B SaaS layout with soft green-gray hero gradient (`#eef3f0` to slate-50 / dark `#1b2320` to `#272829`).
- [x] Added top slim announcement bar highlighting Gemini AI Predictive Maintenance.
- [x] Relocated raw logo out of hero into navigation header and footer only.
- [x] Authored outcome-driven hero copy: "Keep every vehicle moving. Fleet maintenance, under complete control." with commercial proof line.
- [x] Built realistic, high-fidelity live product UI mockup (Work Order #WO-4092, Gemini AI Predictive Advisory, repair stage tracker, technician assignment, and floating downtime savings badge).
- [x] Integrated horizontal outcome metric strip (99.4% Uptime, -38% Downtime, 2.4x Turnaround, $0.18/km Saved) and commercial transport customer badges.
- [x] Replaced technical module cards with 6 business capability cards (Workshop, eDVIR, Gemini AI Diagnostics, Tyre Lifecycle, Fuel Telemetry, Fleet Registry).
- [x] Built interactive "How Teams Run on FI360" persona switcher (Managers, Technicians, Dispatchers, Drivers).
- [x] Converted monolithic code snippet architecture into a clean, business-first "Enterprise Connectivity & Scale" section (hardware agnostic, ERP sync, RBAC/SAML SSO).
- [x] Added customer case studies with quantifiable outcomes and refined outcome-oriented pricing tiers.
- [x] Compiled with Turbopack (`next build` passed with zero errors across all 29 routes).

## Mission-Critical Industry Segments Visual Enhancement
- [x] Acquired and configured 5 realistic, dark-toned commercial photography assets in `frontend/public/images/industries/`:
  - Apex Haulage Logistics → Long-haul heavy trucks linehaul fleet (`apex-haulage.jpg`)
  - Vanguard Cold Chain → Temperature-controlled refrigerated freight & warehouse (`vanguard-cold.jpg`)
  - Titan Infrastructure → Civil construction excavators & earthmoving heavy plant (`titan-civil.jpg`)
  - Metro Transit Hubs → Modern urban municipal passenger transit bus (`metro-transit.jpg`)
  - Nexus Intermodal → Container drayage & maritime port intermodal operations (`nexus-intermodal.jpg`)
- [x] Redesigned the 5-card horizontal layout with background image depth, cool desaturated grading (`grayscale-[35%] brightness-[0.38]`), and multi-layer dark gradient masks for 100% text legibility.
- [x] Added sector badges, operational icons (`Truck`, `Activity`, `Wrench`, `Users`, `Layers`), fleet detail counters, and hover micro-animations.
- [x] Verified full production build with Turbopack (29 routes static compilation passed).
- [x] Upgraded image quality and clarity:
  - Downloaded full 1200w high-resolution photography for all 5 sectors.
  - Removed heavy muddy overlays: increased image brightness to 78% with natural contrast and saturation.
  - Replaced full-card dark overlay with a soft, directional bottom gradient scrim strictly behind the typography.
  - Increased card height to `min-h-[310px]`, opening up 65%+ of the card to prominent, vivid vehicle and equipment imagery.
  - Removed all small icons/emojis from the top-right corner of each card and replaced star rating emojis in case studies with verified B2B deployment badges.

## Fleetio-Inspired "Proven Fleet Outcomes" Redesign & Screen Responsiveness
- [x] Redesigned the "MISSION-CRITICAL INDUSTRY SECTORS" section into a Fleetio-style outcome proof showcase:
  - Theme-aware background adapting seamlessly between light mode (`bg-slate-50`) and custom dark mode (`dark:bg-[#272829]`).
  - Switched from dark monolithic industry cards to 3+2 expansive, high-impact outcome proof cards featuring real-world high-res photography.
  - Bold, prominent outcome metrics overlaid on photography: `$280k`, `99.4%`, `42%`, `99.8%`, `3.2x`.
  - Added company badges, sector classifications, operational context summaries, and interactive "Read the story →" case study links.
  - Directional bottom gradient scrim for 100% typographic contrast in both light and dark themes.
  - Added subtle hover zoom micro-animations (`group-hover:scale-105 transition-transform duration-500`) and rounded-2xl border framing.
- [x] Implemented responsive engineering across all breakpoints (375px mobile, 768px tablet, 1024px laptop, 1440px desktop):
  - Added animated mobile navigation menu with hamburger toggle (`Menu`/`X`), backdrop blur, and full route access (Sign In, Book a Demo, Navigation links).
  - Responsive horizontal swipe/carousel for outcome cards on mobile with touch snapping and scroll indicators.
  - Responsive typography scaling (`text-*` / `sm:text-*` / `lg:text-*`) for headline hierarchy.
  - Responsive grid layouts collapsing from 3/4/5 columns to 1 and 2 columns cleanly on tablet and mobile viewports.
  - Horizontal-scrolling persona switcher tabs on mobile with hidden scrollbars (`.scrollbar-none`).
  - Mobile-optimized footer collapsing into 2-column mobile and 5-column desktop configurations.
- [x] Executed text-only copy alignment for "Fleet Operations in Focus":
  - Renamed section eyebrow to "Fleet Operations in Focus".
  - Updated main subheading to "Explore the possibilities of smarter fleet operations".
  - Preserved carousel mechanics, responsive layouts, and existing photography across the 4 key sectors:
    - Road Freight and Haulage (fleet coordination and maintenance planning for road operations).
    - Infrastructure and Heavy Equipment (equipment monitoring and civil plant coordination).
    - Public Transit and Urban Mobility (fleet visibility and maintenance planning for public transport).
    - Intermodal Container Logistics (coordinating transport assets and operational visibility).
- [x] Verified full production Turbopack build (`next build` compiled all 29 routes statically with 0 errors).

## Production Authentication, Authorization & Customer Account Management
- [x] Backend Authentication & Session Architecture:
  - Created `backend/src/modules/auth/user.model.ts` with Mongoose `User` schema, bcrypt 12-round password hashing, and `select: false` security for password hashes.
  - Implemented `AuthService` (`backend/src/modules/auth/auth.service.ts`): cryptographically signed JWT issuance, password verification, self-service registration, user profile retrieval, and single-use SHA256 hashed password reset token workflow.
  - Implemented Express `authenticate` middleware and `requireRole` RBAC middleware (`backend/src/modules/auth/auth.middleware.ts`), returning HTTP 401 for unauthenticated/forged requests and HTTP 403 for unauthorized role actions.
  - Mounted secure routes (`backend/src/modules/auth/auth.routes.ts`) with IP rate limiting (20 attempts / 15m), Zod payload validation, and HttpOnly `fi360_token` cookie management.
  - Created organization team provisioning endpoint (`backend/src/modules/auth/user.routes.ts`) allowing organization owners and admins to list, invite, and manage team members within their organization boundary.
  - Created secure initial administrator bootstrap CLI script (`backend/src/scripts/bootstrap-admin.ts`), requiring explicit environment credentials (`BOOTSTRAP_ADMIN_PASSWORD` >= 10 chars) and refusing to overwrite existing accounts.
  - Applied `authenticate` middleware across all backend API subsystems (`/api/vehicles`, `/api/drivers`, `/api/maintenance`, `/api/ai`, `/api/tyres`, `/api/fuel`, `/api/inspections`, `/api/transport`, `/api/organizations`), while keeping `/api/health` open for Render uptime monitoring.
- [x] Frontend Integration & Mock Elimination:
  - Removed all mock authentication, simulated delays, fake JWT tokens, and hardcoded test users from `frontend/src/lib/auth/AuthContext.tsx`.
  - Replaced client-side role dropdown on `frontend/src/app/(auth)/login/page.tsx` with production email + password authentication; user role and organization are strictly derived from trusted server-side records.
  - Implemented verified session rehydration (`/api/auth/me`) on page refresh — never treats browser `localStorage` as authoritative proof of authentication.
  - Updated `frontend/src/app/(auth)/register/page.tsx` to execute genuine organization + owner registration.
  - Updated `frontend/src/lib/api.ts` with `authFetch` wrapper attaching `Authorization: Bearer <token>` and credentials to all backend calls.
- [x] Automated Testing & Quality Verification:
  - Created automated test suite `backend/src/scripts/test-auth.ts` (`npm run test:auth`), testing 10 security assertions (401 on unregistered credentials, 401 on forged tokens, 401 on wrong passwords, 201 on registration, 200 on login, 200 on `/api/auth/me`, 200 on protected data access, 401 without token, 200 on `/api/health`, 200 on logout).
  - Executed `npm run test:auth` — 10/10 tests passed (0 failures).
  - Executed `npm run lint` in backend — TypeScript compilation passed with 0 errors.
  - Executed `next build` in frontend — compiled all 29 routes statically with 0 errors.

## 2026-10-24 Security Hardening Follow-up
- [x] Reconciled the codebase against the forensic audit and verified the current auth stack before changing behavior.
- [x] Hardened production env validation to fail closed when `MONGODB_URI` or insecure JWT secrets are missing in production.
- [x] Prevented the `/api/users` listing route from exposing global user data when an authenticated user lacks an organization membership.
- [x] Removed browser-stored bearer-token reliance from the frontend auth flow, relying on verified server-side cookie sessions and `GET /api/auth/me` rehydration instead.
- [x] Cleaned client-side logout/session clearing to remove stale bearer tokens from legacy storage and leave only secure cookie-driven auth state.
- [x] Verified login and registration set the `fi360_token` HttpOnly cookie, reject invalid/cleared cookies, and expose no JWT value in the response body.
- [x] Fixed the TypeScript `TS7053` issue in the vehicle metrics route and reran backend validation.
- [x] Validated with backend TypeScript compilation and the FI360 auth regression suite (`11/11 tests passed`).

## 2026-10-24 Organization User Management API
- [x] Centralized backend role and account-status definitions for model validation and user-management request validation.
- [x] Restricted member listing and management to active organization owners/administrators reloaded from the database.
- [x] Updated authenticated requests to reload the current active user so suspension or role changes take effect for existing JWTs.
- [x] Distinguished revoked/deleted sessions (401) from an unavailable offline database (503) in authenticated requests and `/api/auth/me`.
- [x] Added organization-scoped user creation, status changes, and role changes; normalized email and mapped duplicate-key conflicts to HTTP 409.
- [x] Rejected client-supplied fields outside each operation's contract; organization assignment comes only from the current administrator record.
- [x] Enforced bcrypt's 72-byte password input limit for administrator-created accounts to avoid silently truncated password material.
- [x] Blocked administrator promotion to owner/admin and protected owner accounts from status/role changes.
- [x] Added MongoDB-backed `npm run test:users` integration coverage with local-host/test-database safety checks and a unique-email-index assertion.
- [x] Backend TypeScript check passed; existing authentication regression suite passed (`12/12`).
- [x] Added `npm run test:users:memory`, using a temporary loopback-only MongoDB 7.0.14 instance and the unchanged user-management integration suite.
- [x] User-management integration suite passed against the temporary database (`28/28` assertions); the downloaded binary cache and MongoDB process were cleaned up.
- [x] Authentication regression suite passed (`12/12`) in offline fallback mode; no application database URI was configured.
- [x] Backend TypeScript check and `git diff --check` passed after adding the test runner.

## 2026-10-24 Organization Employee Management Dashboard
- [x] Added an organization employee management page at `/dashboard/admin/users`, accessible to owners and administrators through existing route RBAC.
- [x] Connected organization user listing, employee creation, role updates, and activation/suspension to the existing cookie-authenticated `/api/users` endpoints.
- [x] Applied the backend role-assignment and protected-account rules in the UI; confirmation is required before suspension.
- [x] Added loading, empty, refresh, error, duplicate-email, session-expired, and access-denied handling with responsive light/dark styling.
- [x] Frontend TypeScript check passed; focused ESLint reported 0 errors (one pre-existing unused Sidebar icon warning).
- [x] Production build passed with a temporary, non-production `NEXT_PUBLIC_API_URL` for static generation; no environment setting was persisted.
- [ ] Repository-wide frontend ESLint remains failing on existing lint errors in other files, including pre-existing `any` usage in `frontend/src/lib/api.ts`.

## 2026-10-24 Employee Management End-to-End Verification
- [x] Started a temporary MongoDB 7.0.14 instance bound to loopback and ran the backend with an isolated test database and temporary JWT secret; started the frontend with an explicit local API URL.
- [x] Registered an owner through the frontend, opened Employee Management, listed the owner account, created an employee, and verified the employee was persisted with a bcrypt hash.
- [x] Verified employee login, role update and persistence, duplicate-email feedback, password-field clearing, and recovery after a simulated API 503 without losing displayed rows.
- [x] Verified a non-admin user's management API request returns 403, restricted employee-management navigation is hidden, and direct navigation redirects through RBAC.
- [x] Registered a second organization and verified its member list excludes the first organization's employee; cross-organization status and role updates returned 404.
- [x] Suspended and reactivated the employee through the UI; confirmed new login is rejected and a previously issued token receives 401 after suspension.
- [x] Tightened the employee-management route check and sidebar filter to prevent broad `/dashboard` route prefixes from exposing the admin management path to non-admin roles.
- [x] Focused frontend TypeScript check and production build passed; focused lint had no new errors. Existing API-client lint violations remain at earlier lines, outside the added user API helpers.
- [x] Stopped temporary services and removed the temporary MongoDB binary cache; no database or production configuration was changed.

## 2026-10-24 Backend Production Build and Database-Backed Authentication
- [x] Replaced the backend `build` script that only installed packages with a TypeScript CommonJS production build; configured `npm start` to run the compiled `dist/server.js`.
- [x] Added a build-specific TypeScript configuration matching Node's CommonJS runtime and excluding test scripts from production output.
- [x] Updated Render's build command to compile after `npm ci` and added the compiled entry-point details to the deployment guide.
- [x] Made server startup conditional on direct execution so tests can import the real Express app without opening an unrelated listener.
- [x] Made production login, registration, and session validation fail closed when MongoDB is unavailable, returning service-unavailable responses rather than using in-memory accounts.
- [x] Started the compiled production server against temporary MongoDB; its health endpoint returned HTTP 200 with the database connected.
- [x] Added `npm run test:auth:memory`, which creates a loopback-only MongoDB database named `fi360_auth_test`, validates its generated URI, rejects production invocation, requires database connectivity, and stops the server/database in `finally`.
- [x] MongoDB-backed authentication suite passed 21 assertions: registration/login, invalid credentials, password hashing and response redaction, database organization membership, protected access, cookie attributes, logout, role-change enforcement, suspension/deletion revocation, and HTTP 503 behavior after database disconnect.
- [x] Existing `npm run test:users:memory` passed all 28 database-backed assertions.
- [x] Backend TypeScript check and production compilation passed; schema tests (20 checks), body-parser tests (4 checks), `npm audit` (0 vulnerabilities), and `git diff --check` passed.
- [x] Documented the required Render `JWT_SECRET` secret after supplied failed-deployment logs confirmed the configured service did not have this required production variable. No deployment or production settings were changed.

## 2026-10-25 Render TypeScript Build Dependency Fix
- [x] Diagnosed Render compile errors: `npm ci` ran in production mode and omitted the development-only `@types/jsonwebtoken` and `@types/cookie-parser` needed by `tsc`.
- [x] Initially updated the Render/deployment-guide build commands to install dev dependencies for compilation and prune afterward; a later deployment log showed Render used a dashboard command override instead.
- [x] Reproduced the exact production-mode Render build sequence locally: `npm ci --include=dev`, `npm run build`, and `npm prune --omit=dev` all succeeded; verified Express and Zod remain installed and the declaration packages are pruned.

## 2026-10-25 Render Dashboard Build Override Compatibility
- [x] Investigated the subsequent Render logs: Render used the dashboard override `npm ci && npm run build`, despite the repository blueprint specifying `--include=dev`.
- [x] Promoted only `@types/jsonwebtoken` and `@types/cookie-parser` to regular dependencies so production-only `npm ci` includes the declarations required by the compiler, matching the existing placement of other backend `@types` packages.
- [x] Restored the blueprint and deployment documentation build command to match Render's actual command; this avoids relying on a dashboard setting being synchronized.
- [x] Re-ran the exact logged production-only sequence `NODE_ENV=production npm ci && npm run build`; compilation succeeded with both declaration packages installed as production dependencies.
- [x] Full `npm audit` reported zero vulnerabilities. `npm run lint` under the pruned production-only install reports missing `mongodb-memory-server` types in test-runner scripts; production build excludes those scripts and succeeds.
- [x] Resolved the body-parser DoS advisory by updating the compatible Express 4 transitive dependency from 1.20.8 to 1.20.9.
- [x] Upgraded Zod from 3.25.76 to patched 4.6.7; the backend TypeScript check passes without schema API migration errors.
- [x] Bounded organization module selections to the six supported modules and added schema behavior tests for field requirements, boundaries, defaults, and error formatting.
- [x] Added body-parser regressions confirming valid JSON, malformed JSON rejection, the existing 1 MB request limit, and valid gzip-compressed JSON.
- [x] `npm run test:users:memory` passed all 28 assertions against isolated MongoDB; `npm run test:auth` passed 12 assertions in offline fallback mode.
- [x] Backend TypeScript check, schema tests (20 checks), body-parser tests (4 checks), `npm audit` (0 vulnerabilities), installed dependency-tree verification, and `git diff --check` passed.

## 2026-10-25 Phase 1 Tenant and Security Hardening
- [x] Rechecked the current branch and confirmed the worktree was clean before implementation; kept Phase 2 driver linkage, phone synchronization, and cargo workflows out of scope.
- [x] Replaced organization enumeration and cross-tenant organization access with authenticated tenant-scoped reads; restricted profile updates to owners and allowlisted non-billing fields; kept organization creation inside account registration.
- [x] Added explicit backend resource-role authorization and tenant/database middleware; removed legacy domain fallback services and hard-coded tenant assignment paths.
- [x] Reworked vehicle, driver, maintenance, tyre, fuel, inspection, and transport writes to use validated field allowlists, tenant-scoped queries, and same-tenant vehicle/driver references.
- [x] Bound inspection identity to the verified authenticated account rather than request-provided inspector names; protected AI requests that reference vehicles with a tenant-owned lookup.
- [x] Replaced permissive Vercel CORS patterns with exact origin matching and added trusted-origin plus custom-header CSRF checks for cookie-authenticated mutations and auth mutations.
- [x] Removed the unused frontend in-memory bearer-token state and stopped reading legacy bearer credentials from browser storage; frontend API calls now use the HttpOnly cookie session.
- [x] Changed database-dependent APIs and authentication to fail closed without MongoDB; made readiness return HTTP 503 when database-unavailable and added separate HTTP liveness.
- [x] Added a loopback-only temporary MongoDB security regression suite (`npm run test:security:memory`) and documented the role matrix, deployment-origin setup, and remaining session-revocation limitation.
- [x] Added database-unavailable handling for password reset and mapped mid-request database disconnections to HTTP 503 in authentication handlers.
- [x] Verified the two-tenant security suite (33/33), database-backed authentication suite (22/22, including compiled production startup and expired-cookie rejection), and user-management suite (28/28).
- [x] Backend lint/build, frontend TypeScript/build, schema checks (20), body-parser regressions (4), `npm audit` (0 vulnerabilities), dependency tree, and `git diff --check` passed.
- [x] Confirmed the final diff contains no production deployment, migration, or production-data operations.

## 2026-10-26 Phase 2A Per-Session JWT Revocation
- [x] Add persistent MongoDB-backed session identifiers, per-request revocation checks, and cookie logout revocation.
- [x] Reject legacy tokens without session IDs and document the required one-time reauthentication.
- [x] Verify independent sessions, replay rejection, restart persistence, session-store failures, and all existing auth/security regressions using isolated MongoDB.
- [x] Verify the compiled production server starts against isolated MongoDB and returns HTTP 200 from `/api/health`.
- [x] Final validation: backend lint and production build passed; authentication (30/30), tenant/security (33/33), user management (28/28), schema (20/20), and body-parser (4/4) suites passed; `git diff --check` passed.

## 2026-10-26 Phase 2B Password-Reset Revocation
- [x] Revoke all active sessions belonging to the reset user in the same MongoDB transaction as password update and reset-token consumption.
- [x] Verify reset-token single use, cross-user isolation, and rejection of existing sessions on two concurrent backend processes.
- [x] Verify that unsupported transaction topologies fail closed without changing the password, reset token, or session records.
- [x] Run backend lint/build, authentication (32/32), cross-instance authentication (16 assertions), standalone transaction-failure (3 assertions), tenant/security (33/33), user management (28/28), schema (20/20), and body-parser (4/4) tests against isolated local databases; `git diff --check` passed.

## Driver Portal Access Control and Vehicle Assignment
- [x] Restricted the Driver Portal sidebar link and direct route to driver-role accounts; unauthenticated and unauthorized routes do not render protected page content.
- [x] Added a unique driver-account association and manager-only same-organization linking/unlinking with validation for active driver accounts.
- [x] Added driver self-profile and pre-trip inspection endpoints that derive driver, tenant, vehicle, and inspection identity from the authenticated account and database assignment.
- [x] Replaced placeholder portal vehicle/route data with the driver's linked profile and assigned vehicle; show an explicit no-assignment state and block inspection submission without an assignment.
- [x] Added an interactive pre-trip checklist that records issues for follow-up instead of submitting a false pass.
- [x] Added isolated MongoDB integration coverage for non-driver access denial, per-driver vehicle isolation, unassigned drivers, rejected browser-supplied IDs, inspection attribution, same-tenant linking, cross-tenant linking rejection, and unlink revocation (13 assertions passed).
- [x] Backend TypeScript lint/build, frontend TypeScript check/build (using a temporary local API URL), focused Driver Portal ESLint, and `git diff --check` passed.
- [ ] Broader ESLint over the touched frontend set still reports pre-existing violations in driver roster/API code; no unrelated lint cleanup was included.

## Vercel Frontend Build Configuration
- [x] Removed the ineffective frontend API environment value from `vercel.json` and added a shared API base resolver with the known production Render URL as a fallback; `NEXT_PUBLIC_API_URL` remains an override.
- [x] Documented the production and development defaults and optional Vercel overrides.
- [x] Reproduced the missing-variable prerender failure and verified the frontend production build with and without `NEXT_PUBLIC_API_URL`.

## Structured Driver eDVIR and Defect Workflow
- [x] Extended inspections with server-derived driver/vehicle references, stable submission timestamps, odometer values, structured checklist answers, defect severity/status, driver attestation, idempotency, and review/defect history.
- [x] Added a vehicle-type-specific authoritative checklist; incomplete answers and failed items without descriptions are rejected, and server-designated critical items cannot be downgraded by the browser.
- [x] Added driver-only checklist/history/submission APIs that expose only the authenticated driver's reports and preserve the original vehicle reference after reassignment.
- [x] Added auditable vehicle safety states: all defects restrict vehicles pending review, critical defects place them out of service, and drivers cannot clear restrictions.
- [x] Added authorized manager review, repair verification tied to completed same-tenant maintenance work orders, and trip create/update checks that reject unavailable vehicles.
- [x] Replaced placeholder-only driver and inspection screens with real pre-trip/post-trip reports, server-loaded checklist/history, defect review, and work-order linkage; inspection views no longer fall back to browser-local reports.
- [x] Removed browser-local fallback success for trip creation/status updates and use server-confirmed transport data so safety rejections cannot appear as successful dispatches.
- [x] Documented the eDVIR workflow and explicit limits around attachments, notifications, legacy records, pagination, and non-regulatory attestation in `docs/inspections-edvir.md`.
- [x] Isolated driver-portal/eDVIR integration suite passed, including tenant isolation, attestations, idempotency, defect lifecycle, dispatch blocking, repair verification, and vehicle clearance.
- [x] Backend TypeScript lint/build, frontend TypeScript/production build, focused screen lint, security regression suite (33 assertions), schema suite (20 assertions), and `git diff --check` passed.
- [ ] Broader frontend ESLint still reports six pre-existing `no-explicit-any` errors in `frontend/src/lib/api.ts`; focused screen lint passes and API lint passes with only that legacy rule disabled.

## Updating Vehicle Assignments from Driver Profiles
- [x] Added an Assigned Vehicle selector to existing driver profiles for owner, admin, and fleet-manager roles, using live organization-scoped vehicle records and IDs.
- [x] Reused the existing driver PATCH endpoint and API contract; explicit `null` now safely unsets an assignment, while invalid, nonexistent, and cross-organization vehicle IDs remain rejected.
- [x] Preserved linked account data during assignment changes and immediately updated the selected profile and driver roster from the persisted response.
- [x] Expanded the isolated driver portal suite to verify assignment, reassignment, unassignment, persistence in driver detail/roster responses, unauthorized rejection, tenant validation, and linked-account preservation.
- [x] Backend lint/build, frontend TypeScript check/build, and isolated driver portal integration tests passed.
- [ ] Frontend lint remains failing on existing issues: full run reports 26 errors and 64 warnings; focused driver-page run reports one pre-existing `react-hooks/set-state-in-effect` error and seven unused-import warnings.

## Workshop Vehicle Identity and Cost Accuracy
- [x] Removed the workshop's hardcoded vehicle-registration fallback and local work-order success/cache paths; vehicle selection and work-order reads/writes now use authenticated backend records.
- [x] Persisted the inspection's vehicle ID and original registration snapshot on defect work orders, and resolve older unsnapshotted records only through same-organization vehicle records.
- [x] Made maintenance costs optional, distinguish entered zero/amounts from unrecorded costs, and show pending estimates without counting them as spend.
- [x] Kept inspection-linked work orders bound to the inspection vehicle and retained the required completed-repair verification and authorized safety-clearance workflow.
- [x] Verified the original KBW 434N identity remains on the linked work order after the vehicle's current registration changes; foreign vehicle/work-order access is rejected.
- [x] Verified pending estimates, explicit zero, and entered costs persist distinctly on maintenance refetch; safety remains blocked until repair completion and authorized clearance.

## 2026-11-04 Cross-Tab Driver Session Isolation
- [x] Added cross-tab authentication-change notifications with storage-event fallback and focus-based server session revalidation.
- [x] Clear the authenticated user while revalidating and reject stale session refreshes and driver-portal responses after a shared-cookie account switch.
- [x] Bind driver profile, checklist, vehicle, and inspection-history state to the server-verified authenticated user; clear persisted fleet, tyre, fuel, team, audit, and legacy user-profile browser data during authentication transitions.
- [x] Set private no-store response headers on backend API responses and disable browser caching for driver-portal requests.
- [x] Added frontend regressions for Account A-to-B changes, stale response suppression, cache clearing, logout/session expiry, and refreshed vehicle data.
- [x] Backend `npm run lint`, `npm run build`, and `npm run test:driver-portal:memory` passed; frontend `npx tsc --noEmit`, `npm test` (5/5), focused ESLint, and `npm run build` passed; `git diff --check` passed.
- [ ] Actual independent-browser-tab behavior and Vercel-to-Render cookie behavior remain unverified; production deployment version and production record isolation were not accessed or changed.

## 2026-11-04 Isolated Playwright Browser E2E Setup
- [x] Configured Playwright to require the installed Microsoft Edge channel (`FI360_E2E_BROWSER_CHANNEL=msedge`), use independent test contexts plus a shared-session multi-tab scenario, and retain failure screenshots/traces; disabled video to avoid the unavailable FFmpeg runtime.
- [x] Added a guarded browser-test runner using a fresh MongoDB 7.0.14 memory server bound to loopback; validates the exact disposable database URI, rejects ambient production database/API URLs, and confirms an empty database before seeding.
- [x] Generates temporary E2E accounts and same-/cross-organization fixtures in memory without hardcoded passwords or persisted credentials; starts local backend/frontend services and tears them down after the run.
- [x] Prepared browser coverage for driver submissions/history, driver-to-driver isolation, manager tenant access, direct backend authorization, refresh/re-authentication, cross-tab changes, and defect-to-clearance-to-dispatch safety workflow.
- [x] Documented browser installation and the isolated test command in `docs/testing/browser-e2e.md`.
- [x] Confirmed Playwright discovers and runs all four scenarios in Microsoft Edge against the fresh loopback-only MongoDB memory server; all four passed.
- [x] Verified Driver A/Driver B submission and history isolation, direct unauthorized inspection/defect rejection, manager same-organization access, foreign-organization rejection, and the defect-to-work-order-to-authorized-clearance-to-dispatch workflow (blocked before clearance, allowed afterward).
- [x] Frontend TypeScript, focused Playwright ESLint, Playwright discovery, and `git diff --check` passed; test runner shut down its local services and isolated database.
- [x] Isolated driver-portal/eDVIR integration and schema tests passed; backend lint/build, frontend TypeScript/build, focused workshop lint, and `git diff --check` passed.
- [ ] Repository-wide frontend ESLint reports 19 errors and 55 warnings in existing code, including pre-existing `any` usage in `frontend/src/lib/api.ts`; focused workshop page lint passes.
- [ ] Legacy work orders without a registration snapshot can only display the current same-organization vehicle plate; historical plate identity cannot be reconstructed. Existing zero costs are treated as unrecorded unless explicitly marked because their provenance cannot be inferred safely.

## 2026-11-04 Vehicle Cache and Logout Failure Remediation
- [x] Scoped vehicle cache ownership to the verified user and organization; invalidated pending requests on identity changes and logout, verified ownership on reads/writes, and prevented stale responses or 401/403 responses from using another account's cache.
- [x] Made logout always expire the browser cookie after a revocation attempt; return HTTP 500/503 on revocation failure and log a generic message without token or cookie data.
- [x] Made the frontend clear protected state immediately, verify the logout response, report server/network failure without claiming successful revocation, and display failures from the Topbar.
- [x] Added vehicle-cache ownership/race/failure regressions and frontend logout failure/network tests; backend auth tests now cover 500/503 revocation failures and cookie expiration.
- [x] Frontend focused tests passed (14/14); frontend TypeScript passed; backend lint and build passed; isolated MongoDB auth suite passed (35/35); isolated Microsoft Edge browser suite passed (4/4); `git diff --check` passed.
- [ ] Focused frontend ESLint reports only the pre-existing explicit-`any` errors at `frontend/src/lib/api.ts:213`; changed frontend files otherwise pass ESLint, and `api.ts` passes with that existing rule violation suppressed.
- [x] No production access, deployment, commit, or push was performed; pre-existing unrelated worktree changes were preserved.
- [x] Extended the identity/generation guard to workshop vehicle loading and prevented the workshop modal from rendering results owned by a different account.
- [x] Scoped tyre/fuel cache entries to verified user and organization; guarded reads and writes across auth changes, and rejected authorization responses rather than falling back to cached records.
- [x] Added workshop delayed-response, tyre/fuel account-switch, authorization-failure, and missing-identity regressions; focused frontend suite passed (21/21), TypeScript passed, focused ESLint passed, and `git diff --check` passed.

## 2026-11-04 Workshop Work-Order Identity Isolation
- [x] Bound workshop work-order loads to the verified user and organization; hide prior results immediately on identity changes and reject stale responses after account or organization switches.
- [x] Reused the shared authenticated request generation guard for work-order list, create, and status-update calls; no local or cached work-order fallback is used on authorization failures.
- [x] Added regressions for account switching in both directions, organization changes, unmounting, refresh/loading, load errors, and HTTP 401/403 responses.
- [x] Focused workshop, cache, and session-isolation suite passed (30/30); frontend TypeScript and focused ESLint passed; `git diff --check` passed.

## 2026-11-04 Preview API and Test Discovery Hardening
- [x] Removed the implicit production API URL fallback; explicitly validate development, test, staging, and production API origins and fail closed for missing, malformed, or mismatched deployment configuration.
- [x] Require Preview API URL to match an explicit staging API origin and differ from the explicit production origin; production API URL must match its explicit production origin.
- [x] Validate API configuration both during Next.js config loading/build and at frontend API module initialization; configured Vitest and the isolated browser runner to use only loopback API origins.
- [x] Restricted Vitest discovery to `src/**/*.test.*`, retained Playwright discovery under `e2e`, and added a sequential `test:all` command with documentation.
- [x] Added API URL resolver regressions and documented the required Vercel environment scopes.
- [x] API URL tests passed (12/12); full frontend Vitest passed (42/42); frontend TypeScript and focused ESLint passed; Next config accepted valid staging/production origins and rejected missing or production-targeting Preview configuration; `git diff --check` passed.
- [ ] Isolated Microsoft Edge E2E discovered all four tests, but Driver A login remained on `/login` after the API returned success; 1 test failed and 3 serial dependent tests did not run. No auth/E2E assertions were changed.

## 2026-12-13 Mongoose 9 Backend Stabilisation
- [x] Replaced the password pre-save callback hook with promise-based async middleware, preserving 12-round bcrypt hashing and password modification checks.
- [x] Removed null linked-user values from driver creation payload construction while retaining organization scoping and existing validation.
- [x] Typed inspection outcomes with the `InspectionOutcome` union and vehicle safety filters/updates with actual vehicle safety-state types.
- [x] Backend build and lint pass with Mongoose 9.13.4 and MongoDB 7.9.1; memory-backed auth, cross-instance auth, transaction-failure, driver, user, security, body-parser, and schema suites pass.
- [x] Upgraded the backend development dependency `mongodb-memory-server` from 11.5.0 to 12.0.0, retaining Mongoose 9.13.4 and the MongoDB 7.0.14 test binary; full and production audits report zero vulnerabilities and all memory-based suites pass.
- [x] Normalized empty and null driver `linkedUserId` update values to an unlink operation using MongoDB `$unset`; added regressions for null, empty, valid, invalid, and cross-organization linked-user updates.
- [ ] Live `test:users` remains guarded until `FI360_TEST_MONGODB_URI` is explicitly configured for a dedicated test database.