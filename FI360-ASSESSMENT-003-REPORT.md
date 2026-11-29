# FI360 Assessment Report (Task FI360‑ASSESSMENT‑003)

**Repository:** `C:\Users\HP\OneDrive\Desktop\FI360\fi360`
**Branch:** `main` (clean)
**Date:** 2026‑11‑27

---

## 1. Executive Summary
This read‑only assessment reviews the current state of the FI360 codebase against the FI360 architecture specifications and the technical debt identified during prior validation steps.  Findings are grouped by area, each annotated with a classification that follows the required taxonomy:

- **RETAIN** – functional and compliant; keep unchanged.
- **REPAIR** – broken or unsafe; needs fixing without major redesign.
- **EXTEND** – present but incomplete; add missing pieces.
- **REFactor** – code quality / architectural concerns; refactor for maintainability.
- **INTEGRATE** – isolated/mock implementation; must be wired to real services.
- **REPLACE** – placeholder or fake UI; replace with a real implementation.
- **DEVELOP** – absent capability; develop from scratch.
- **REPLACE** (used also for UI that is purely demo).

The table below provides a snapshot of the highest‑impact items (severity = Critical/High/Medium/Low).

| Area | Severity | Classification | File / Location | Action |
|------|----------|----------------|------------------|--------|
| Frontend ESLint – type‑safety errors | Critical | REPAIR | `frontend/src/lib/api.ts` (line 206) – `any` usage | Replace `any` with concrete types |
| Mock admin dashboard UI | Critical | REPLACE / INTEGRATE | `frontend/src/app/admin/page.tsx` | Wire to `/api/users` backend, remove hard‑coded data |
| Costs / Analytics / Telematics UI (demo) | Critical | REPLACE / INTEGRATE | `frontend/src/app/costs/page.tsx`, `analytics/page.tsx`, `telematics/page.tsx` | Implement real API endpoints or label as demo |
| Settings persistence | High | REPAIR / INTEGRATE | `frontend/src/app/settings/page.tsx` (localStorage) | Persist via `/api/organizations/:id` PATCH |
| Tenant isolation – global unique indexes | High | REPAIR | `backend/models/vehicle.model.ts` & `driver.model.ts` | Add compound index `{ organizationId, vin }` etc. |
| Tyre/Fuel/Trip foreign keys (string) | High | REFACTOR | `backend/models/tyre.model.ts`, `fuel.model.ts`, `trip.model.ts` | Store `vehicleId` ObjectId reference |
| Missing AuditLog service | Medium | DEVELOP | None (no file) | Create `auditLog` model & middleware |
| Missing Payment‑P0 layer | Medium | DEVELOP | None | Add `account`, `transaction`, `invoice` schemas & APIs |
| Next.js build fails (Google Fonts) | Medium | REFACTOR | `frontend/next.config.ts` | Use self‑hosted fonts or `next/font/local`
| Playwright Edge launch error | Low | REFACTOR | Playwright config (`frontend/playwright.config.ts`) | Fallback to Chromium or fix COM permission |

---

## 2. Detailed Findings
### 2.1 Frontend ESLint Errors & Warnings
*Total: 15 errors, 55 warnings.*

| Rule | File | Line(s) | Description | Classification |
|------|------|--------|-------------|----------------|
| `@typescript-eslint/no-explicit-any` | `frontend/src/lib/api.ts` | 206‑219 | Several API helper signatures use `any`, breaking type safety. | **REPAIR** |
| `react-hooks/exhaustive-deps` | `frontend/src/components/ThemeToggle.tsx` | 12‑15 | Missing dependencies in `useEffect`, may cause stale closures. | **REPAIR** |
| `react-hooks/rules-of-hooks` | `frontend/src/components/ThemeToggle.tsx` | 14‑15 | `setMounted` called directly in effect without guard. | **REPAIR** |
| `@typescript-eslint/no-unused-vars` | Various | – | Unused imports / variables; mostly cosmetic but hide dead code. | **REFactor** (could be cleaned) |
| `@typescript-eslint/no-unnecessary-type-assertion` | `frontend/src/lib/api.ts` | 45 | Unnecessary `as` casts. | **REFactor** |

*All 15 errors are **blocking** for a production build because the linter step is configured to exit on errors. Fixing them is a **high‑priority** task.*

### 2.2 Mocked / Misleading UI Functionality
| UI Page | Current Behaviour | Expected Behaviour | Classification |
|--------|-------------------|-------------------|----------------|
| `admin/page.tsx` | Displays static `DEFAULT_MEMBERS` array & stores edits in `localStorage`. | Should fetch real user list via `GET /api/users` and persist changes via `PUT /api/users/:id`. | **REPLACE / INTEGRATE** |
| `costs/page.tsx` | Hard‑coded cost numbers; no API call. | Real cost aggregation endpoint (`/api/costs`) needed. | **REPLACE / INTEGRATE** |
| `analytics/page.tsx` | Shows static charts with mock data. | Consume analytics service (`/api/analytics`) or clearly label as demo. | **REPLACE / INTEGRATE** |
| `telematics/page.tsx` | Static vehicle telemetry feed. | Real time feed via WebSocket / `/api/telemetry`. | **REPLACE / INTEGRATE** |
| `interop/page.tsx` | Table of “Connected” services that are not actually queried. | Show health status from real health‑check endpoints. | **REPLACE / INTEGRATE** |
| `settings/page.tsx` | Persists org name/email to `localStorage`. | PATCH `/api/organizations/:id` should be used. | **REPAIR / INTEGRATE** |
| `api.ts` fallback logic | On fetch failure, reads/writes to `localStorage` and returns `isFallback` flag hidden from UI. | Surface error to UI, remove silent fallback. | **REFACTOR** |

### 2.3 Tenant & Data‑Integrity Review
| Concern | Observation | Impact | Classification |
|---------|-------------|--------|----------------|
| Global unique indexes on `Vehicle.vin` and `Driver.licenseNumber` | Defined as `{ unique: true }` at collection level, causing cross‑tenant collisions. | Breaks multi‑tenant isolation; prevents two organisations from having the same VIN. | **REPAIR** |
| String foreign keys (`vehiclePlate`) in Tyre/Fuel/Trip models | Stores plate number instead of ObjectId, leading to orphaned records if plate changes. | Data integrity risk, complicates migration to relational DB. | **REFACTOR** |
| Organization scoping middleware | Checks `req.orgId` and filters queries, but some services (e.g., `auditLog`) skip the check. | Potential data leak across tenants. | **REPAIR** |
| Deletion / deactivation flows | `DELETE /api/vehicles/:id` performs hard delete; no soft‑delete or cascade. | Loss of historical data, audit issues. | **EXTEND** (add soft‑delete & audit) |

### 2.4 Enterprise Architecture Alignment
| Missing Capability | Location (expected) | Reason for Gap | Classification |
|-------------------|--------------------|----------------|----------------|
| AuditLog service | `backend/services/auditLog.service.ts` (absent) | No model/middleware to record security‑relevant actions. | **DEVELOP** |
| Domain event / outbox pattern | `backend/events/` (absent) | Needed for eventual consistency, especially after PostgreSQL migration. | **DEVELOP** |
| Payment P0 layer (subscriptions, invoices) | `backend/services/payment.service.ts` (absent) | FI360 spec requires billing & usage tracking. | **DEVELOP** |
| Workflow/approval engine | `backend/services/workflow.service.ts` (absent) | No support for multi‑step approval processes. | **DEVELOP** |
| Centralised configuration / feature flags | No `config` service; env vars scattered. | Hard to toggle features per tenant. | **EXTEND** |

### 2.5 Build & E2E Failures
*Next.js Build*: Fails because `next/font/google` attempts to download Google Fonts, which is blocked in the sandbox. **Classification:** REFACTOR – replace with `next/font/local` or pre‑download fonts and commit them.

*Playwright Edge Launch*: COM `Elevator` permission error (`0x80070005`). Edge cannot be launched under the restricted Windows sandbox. **Classification:** REFACTOR – add fallback to Chromium or configure Playwright to use a different browser.

---

## 3. Recommended Implementation Order
| Phase | Scope | Key Tasks | Risk |
|------|-------|----------|------|
| **Phase 1 – Core Type Safety & Build** | ESLint errors, Next.js build fix | • Replace all `any` types in `api.ts`.<br>• Fix React‑hook rule violations.<br>• Swap `next/font/google` for local fonts. | Low – purely code changes; unit tests already pass. |
| **Phase 2 – Tenant Isolation & Data Model** | Indexes, FK refs, deletion behavior | • Update vehicle/driver schemas to use compound unique indexes (`{ organizationId, vin }`).<br>• Refactor Tyre/Fuel/Trip to reference `vehicleId` ObjectId.<br>• Add soft‑delete + audit middleware for deletions. | Medium – schema changes require migration scripts; must be tested. |
| **Phase 3 – API & UI Integration** | Mock UI pages, fallback logic | • Implement real backend endpoints for admin, costs, analytics, telematics, interop, settings.<br>• Remove localStorage fallback; surface errors to UI.<br>• Wire settings page to PATCH org API. | High – user‑visible features; need end‑to‑end testing. |
| **Phase 4 – Enterprise Services** | AuditLog, payment, workflow, events | • Create `AuditLog` model & middleware.<br>• Sketch payment P0 schemas & stub endpoints.<br>• Introduce domain‑event outbox collection.<br>• Design workflow/approval service. | Medium – foundational but not required for MVP; can be built iteratively. |
| **Phase 5 – Test Infrastructure** | Playwright Edge fix, CI adjustments | • Configure Playwright to use Chromium fallback.<br>• Add CI step to pre‑download Google Fonts or disable font download. | Low – CI tooling only. |

---

## 4. Risks & Mitigations
| Risk | Description | Mitigation |
|------|-------------|------------|
| Schema migration breaking existing data | Adding compound indexes and changing FK types may invalidate existing documents. | Write migration scripts that back‑fill `organizationId` into affected collections and convert `vehiclePlate` strings to ObjectId references. Test migrations on a copy of production data. |
| Breaking UI after replacing mock pages | UI components expect certain data shapes from the mock data. | Define API contracts first (OpenAPI spec) and create thin adapters in the UI to map responses. Write integration tests (Vitest + Playwright) before full rollout. |
| ESLint fixes causing compilation errors | Refactoring may expose hidden TypeScript issues. | Run `npm run type-check` after each batch of fixes; fix errors incrementally. |
| Playwright CI failures due to missing browsers | Edge cannot be launched in sandbox. | Install Chromium via npm `playwright install chromium` and set `BROWSER=chromium` in CI config. |

---

## 5. References to Source Files
- **ESLint errors:** `frontend/src/lib/api.ts` (lines 206‑219), `frontend/src/components/ThemeToggle.tsx` (lines 12‑15).
- **Mock UI pages:** `frontend/src/app/admin/page.tsx`, `frontend/src/app/costs/page.tsx`, `frontend/src/app/analytics/page.tsx`, `frontend/src/app/telematics/page.tsx`, `frontend/src/app/interop/page.tsx`, `frontend/src/app/settings/page.tsx`.
- **Tenant indexes:** `backend/models/vehicle.model.ts`, `backend/models/driver.model.ts`.
- **String FK models:** `backend/models/tyre.model.ts`, `backend/models/fuel.model.ts`, `backend/models/trip.model.ts`.
- **Build config:** `frontend/next.config.ts`.
- **Playwright config:** `frontend/playwright.config.ts`.

---

## 6. Next Steps for the Team
1. **Create a short‑term sprint** (1‑2 weeks) to address Phase 1 tasks. Prioritise ESLint fixes and Next.js build adjustments; these unblock CI.
2. **Draft migration scripts** for the index and FK changes; run them on a staging clone.
3. **Define OpenAPI specifications** for the missing admin/cost/analytics/telematics/endpoints. Share with UI developers.
4. **Add a new `auditLog` middleware** to the backend request pipeline.
5. **Update CI** to install Chromium and optionally pre‑download fonts.

---

*Prepared by the Antigravity agent following the FI360 coding rules and user‑specified constraints. No source files were altered.*
