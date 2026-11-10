# FI360 Development Task Tracker

## Project Overview

- **Project:** Fleet Intelligence 360 (FI360)
- **Purpose:** A multi-tenant fleet, asset, transport, commercial, partner, and financial intelligence platform with defined domain ownership and provider-agnostic integrations.
- **Current development stage:** Stage 1 Foundation is in progress; Stages 2 and 3 have partial operational implementations; Stages 4–6 have not started as architecture milestones.
- **Current Git branch:** `promote/driver-portal`
- **Audit date:** 2026-11-09
- **Overall status:** Partially compliant with the updated architecture; not production-ready against its seven-layer/16-domain target.
- **Governing architecture:** [FI360 Architecture Mapping with Payment Layer](docs/FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx)
- **Governing development procedures:** [FI360 Developer Instruction Manual](<docs/FI360 Developer Instructio1.docx>)
- **Architecture audit:** [FI360 Architecture Compliance Audit](docs/audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)
- **Existing historical tracker:** [tasks.md](tasks.md) remains unchanged. It contains user-owned history and is modified in the pre-audit worktree.

The current audit resolves the source documents’ earlier 15-domain/six-layer passages in favor of the updated 16-domain/seven-layer model. Payment & Financial Services is a cross-cutting layer, not a seventeenth domain. No application code was changed as part of this audit.

## Completed

These are items independently verified during the 2026-11-09 audit. A passing test is evidence for its covered behavior only; it is not a claim of full product or production readiness.

### Platform Foundation

- [x] Backend TypeScript check passed with `npm.cmd --prefix backend run lint` (`tsc --noEmit`).
- [x] Production startup/readiness path was exercised by `npm.cmd --prefix backend run test:auth:memory`; compiled local server health returned HTTP 200 against its isolated MongoDB replica set.

### Authentication and Authorization

- [x] Isolated Mongo-backed auth regression passed: 35 assertions, including session lookup, logout, cookie attributes, suspension/deletion, password reset, and database outage. The failed-revocation case remains an open security task because the session is still accepted.
- [x] Frontend API origin configuration passed 12 tests for loopback development, explicit staging/production origin matching, and fail-closed missing/mismatched URL behavior.

### Tenant and Organization Management

- [x] Isolated user-management suite passed 28 assertions for organization-scoped users, role changes, suspension, credential redaction, and membership checks.
- [x] Isolated security suite passed 33 assertions, including organization boundaries and object-level read/write rejection.

### Fleet and Asset Management

- [x] Tenant security suite exercised organization-scoped vehicle listing, detail/mutation isolation, and server-derived ownership.
- [x] Workshop cache regression and identity-change tests passed as part of the 42 frontend tests.

### Commercial and Customer Management

- No commercial/customer workflow is marked complete; no domain implementation or verification was found.

### Freight and Cargo

- No freight, consignment, cargo, or POD workflow is marked complete; no domain implementation or verification was found.

### Transport Operations

- [x] Isolated security and driver-portal suites verified tenant-scoped trip access and dispatch blocking when a vehicle has unresolved safety restrictions.

### Driver Intelligence

- [x] Isolated driver portal/eDVIR integration suite exited successfully. It exercised linked driver identity, tenant isolation, inspection idempotency, defect history, and cross-organization rejection.
- [x] Frontend driver-session isolation tests passed as part of the 42 frontend tests.

### Workshop

- [x] Isolated driver portal/eDVIR integration suite verified inspection-linked work orders, cost states, repair review, safety clearance, and post-clearance dispatch.
- [x] Workshop page identity and stale-response tests passed as part of the 42 frontend tests.

### Tyres

- [x] Isolated security suite verified tenant-scoped tyre reads and rejection of foreign-organization vehicle references.
- Offline tyre mutation fallbacks remain outstanding; basic record isolation is not full tyre lifecycle functionality.

### Fuel

- [x] Isolated security suite verified tenant-scoped fuel reads and rejection of foreign-organization vehicle references.
- Offline fuel mutation fallbacks and missing trip/driver/cost intelligence remain outstanding.

### Inventory and Procurement

- No inventory/procurement capability is marked complete; no domain implementation or verification was found.

### Telematics and IoT

- No provider integration or normalization pipeline is marked complete. Existing vehicle telemetry fields and dashboard sample data are not verified telemetry.

### Finance and Payment

- No financial ledger, billing, payment, reconciliation, or provider capability is marked complete. P0 foundation is a pending Stage 1 task.

### AI and Executive Intelligence

- A backend maintenance-prediction route exists, but no end-to-end prediction quality, KPI governance, executive rollup, or real analytics data is marked complete.

### Partner Ecosystem

- No formal partner domain is marked complete. Marketplace and settlements are future-stage capabilities.

### Testing and Security

- [x] Frontend Vitest suite: 42 tests passed across 5 files.
- [x] Backend schema regressions: 20 checks passed.
- [x] Backend body-parser regressions: 4 checks passed.
- [x] Backend security integration: 33 assertions passed against isolated MongoDB.
- [x] Backend user-management integration: 28 assertions passed against isolated MongoDB.
- [x] Backend authentication integration: 35 assertions passed against isolated MongoDB and the compiled local production server.
- [x] Frontend TypeScript check passed with the installed compiler and `--noEmit`.
- [x] Backend TypeScript check passed.

### Documentation

- [x] Read both governing Word documents and created the architecture compliance audit without changing either source document.
- [x] Recorded the branch/worktree baseline and kept existing application and user-owned changes untouched.

## Work in Progress

- [ ] **FI360-SEC-001 — Logout revocation safety:** Session records and revocation checks exist, but when revocation fails the browser cookie is cleared while the old session remains accepted. Resolve and implement a server-side guarantee; add recovery/retry tests.
- [ ] **FI360-ARCH-001 — Tenant and master-data foundations:** Organization scoping is implemented, but no explicit tenant model or governed master-data domain exists; choose and document identity/ownership semantics.
- [ ] **FI360-ARCH-002 — Audit and event backbone:** Some inspection and vehicle safety histories are append-oriented, but there is no central audit model, domain event catalog, durable outbox, retry, or consumer framework.
- [ ] **FI360-PAY-001 — Payment P0:** Payment is not implemented. The normalized model and boundaries must be designed and approved before starting provider rails.
- [ ] **FI360-CORE-001 — Commercial and freight foundations:** Transport records exist, but no order, customer, contract, freight, cargo, or POD source workflow is implemented.
- [ ] **FI360-OPS-001 — Workshop/inventory handoff:** Defect-to-work-order safety flow exists; inventory, procurement, parts issuance, and supplier invoices do not.
- [ ] **FI360-FE-001 — Product truth and persistence:** Some API helpers and dashboard screens return stale, local-only, or static data. Work orders and trip mutations are server-confirmed, but several vehicle/tyre/fuel and health/AI paths are not.
- [ ] **FI360-TEST-001 — Verification quality:** Unit and isolated integration tests pass, but the latest recorded browser E2E run failed; source lint and full lint both fail.

## Pending Tasks

### Critical Architecture and Security Foundations

#### FI360-PAY-001 — Designing the P0 Payment & Financial Services foundation

- **Priority:** CRITICAL
- **Affected domain:** Platform & Tenant Core; Financial Services layer; Finance boundary
- **Affected architecture layer:** Financial Services, Data, Platform Governance, Integration
- **Governing requirement:** Architecture addendum P0; manual P2/P3/P6/P8 and payment Definition of Done.
- **Dependencies:** FI360-ARCH-001 and FI360-ARCH-002; owner approval of ledger and currency decisions.
- **Expected result:** Approved normalized provider/account/transaction/currency model and payment boundary; no provider-specific business-domain logic.
- **Acceptance criteria:** Define all P0 objects, tenant/organization ownership, currency/exchange context, idempotency scope, audit metadata, secret handling, source references, and payment-role permissions. Document which later P1/P2/P3 features depend on it. Do not add P1 provider rails in this design task.
- **Suggested verification:** Architecture review checklist; schema/API contract review; negative tenant-boundary and duplicate-initiation test plan.
- **Relevant paths:** `docs/FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx`, `docs/FI360 Developer Instructio1.docx`, `backend/src/modules/auth/`, future financial-services module.

#### FI360-SEC-001 — Guarantee session revocation on logout

- **Priority:** HIGH
- **Affected domain:** Platform & Tenant Core
- **Affected architecture layer:** Platform Governance, Data
- **Governing requirement:** Manual P8; security-by-default golden rule; session lifecycle.
- **Dependencies:** None; sequence before any production rollout or further auth changes.
- **Expected result:** Logout cannot be mistaken for successful revocation while an unrevoked session remains usable.
- **Acceptance criteria:** Decide user-visible behavior when revocation storage is unavailable; ensure server session semantics are safe across database outage/recovery; retain cookie-clearing behavior; do not expose session tokens in logs; cover retry and stale-session scenarios.
- **Suggested verification:** Extend isolated MongoDB auth regression to prove the session cannot resume after a failed logout and database recovery; verify independent sessions remain isolated.
- **Relevant paths:** `backend/src/modules/auth/auth.routes.ts`, `backend/src/modules/auth/auth.service.ts`, `backend/src/scripts/test-auth.ts`, `frontend/src/lib/auth/AuthContext.tsx`.

#### FI360-ARCH-001 — Approving tenant, organization, and master-data ownership

- **Priority:** HIGH
- **Affected domain:** Platform & Tenant Core; Organization & Master Data
- **Affected architecture layer:** Business Domains, Data, Platform Governance
- **Governing requirement:** Golden rules; manual P1/P2/P8; general Definition of Done.
- **Dependencies:** Product owner/architecture approval.
- **Expected result:** A canonical model for tenant, organization, branch, owner, shared master records, and domain references.
- **Acceptance criteria:** State whether organization is the tenant boundary or a separate tenant entity is required; define record ownership fields and migration/backfill policy; define master-data owner and ID reference rules; resolve global versus tenant-scoped unique identifiers; document the approved 16 domain owners.
- **Suggested verification:** Architecture review; schema mapping; two-tenant integration test matrix for every current and future resource.
- **Relevant paths:** `backend/src/modules/organization/organization.model.ts`, `backend/src/modules/auth/user.model.ts`, `backend/src/modules/vehicle/vehicle.model.ts`, `backend/src/modules/drivers/driver.model.ts`, `docs/architecture.md`.

#### FI360-ARCH-002 — Establishing durable audit and event contracts

- **Priority:** HIGH
- **Affected domain:** Platform & Tenant Core and all 16 business domains
- **Affected architecture layer:** Data, Platform Governance, Integration, Intelligence
- **Governing requirement:** Manual P2/P4/P8 and the general Definition of Done; vehicle breakdown cascade.
- **Dependencies:** FI360-ARCH-001; event/outbox decision approval.
- **Expected result:** Versioned event and audit designs with tenant/source context and recoverable delivery.
- **Acceptance criteria:** Define event names/owners/schemas, append-only audit fields, durable publication/outbox, idempotent consumers, retry/dead-letter recovery, retention, and failure alerts; trace the breakdown flow without direct cross-domain database ownership.
- **Suggested verification:** Contract tests; duplicate/retry/outage integration tests; audit actor/tenant assertions.
- **Relevant paths:** `backend/src/server.ts`, `backend/src/modules/inspections/`, `backend/src/modules/maintenance/`, future event/audit modules.

### High-Priority Implementation

#### FI360-API-001 — Standardizing domain API contracts

- **Priority:** HIGH
- **Affected domain:** Platform & Tenant Core and all API-owning domains
- **Affected architecture layer:** Business Domains, Integration, Platform Governance
- **Governing requirement:** Manual P1/P3/P4/P8.
- **Dependencies:** FI360-ARCH-001 and FI360-ARCH-002.
- **Expected result:** Versioned, normalized API contracts with consistent errors and domain-owned service boundaries.
- **Acceptance criteria:** Specify resource ID references, request/response/error shapes, pagination, authorization, tenant scope, idempotency criteria, versioning, and integration tests; replace UI-only claims of endpoints that are not implemented.
- **Suggested verification:** Contract/schema tests for cross-domain calls and negative authorization cases.
- **Relevant paths:** `backend/src/server.ts`, `backend/src/modules/`, `frontend/src/app/(dashboard)/dashboard/interop/page.tsx`, `docs/architecture.md`.

#### FI360-FE-001 — Removing misleading fallback success and sample operations data

- **Priority:** HIGH
- **Affected domain:** Fleet, Tyres, Fuel, AI, Executive/Experience
- **Affected architecture layer:** Experience, Data, Intelligence
- **Governing requirement:** PRD zero-dead-UI/production-quality requirements; manual P3/P7 and error-contract requirements.
- **Dependencies:** None for correcting labels/error outcomes; API contracts may be needed for replacement data.
- **Expected result:** UI reports persistence and live status only when the backend/provider confirms it.
- **Acceptance criteria:** Remove local-only success returns for failed create/update/delete operations; do not mark fixed AI/health fallbacks as real; make any permitted cached read explicitly stale/offline; replace or clearly label sample cost, analytics, telematics, and interop values.
- **Suggested verification:** Frontend tests for API outage, 401/403/5xx, retries, and success only after server confirmation.
- **Relevant paths:** `frontend/src/lib/api.ts`, `frontend/src/app/(dashboard)/dashboard/costs/page.tsx`, `frontend/src/app/(dashboard)/dashboard/analytics/page.tsx`, `frontend/src/app/(dashboard)/dashboard/telematics/page.tsx`, `frontend/src/app/(dashboard)/dashboard/interop/page.tsx`.

#### FI360-CORE-001 — Building Commercial/Customer and Freight/Cargo foundations

- **Priority:** HIGH
- **Affected domain:** Commercial & Customer Management; Freight & Cargo Management; Transport Operations
- **Affected architecture layer:** Business Domains, Data, Experience
- **Governing requirement:** Stage 2; commercial order-to-cash and freight lifecycle.
- **Dependencies:** FI360-ARCH-001 and FI360-API-001.
- **Expected result:** A customer/contract/rate-card to freight order/consignment/POD workflow that can create a linked transport plan.
- **Acceptance criteria:** Define domain-owned IDs, tenant scope, validation, lifecycle history, permissions, error contract, and events; transport may only reference an authorized source order; do not implement invoice/payment movement ahead of P0.
- **Suggested verification:** API contract and isolated tenant tests; end-to-end order-to-trip test with unauthorized/cross-tenant rejection.
- **Relevant paths:** `backend/src/modules/transport/`, future commercial/freight modules, `frontend/src/app/(dashboard)/dashboard/transport/`.

#### FI360-OPS-001 — Connecting Workshop work orders to Inventory & Procurement

- **Priority:** HIGH
- **Affected domain:** Workshop Intelligence; Inventory & Procurement
- **Affected architecture layer:** Business Domains, Data
- **Governing requirement:** Stage 3; breakdown-to-repair and parts procurement workflow.
- **Dependencies:** FI360-ARCH-001, FI360-ARCH-002, FI360-API-001.
- **Expected result:** A traceable parts requirement → stock check → requisition/order → receipt/issue → repair completion flow.
- **Acceptance criteria:** Inventory owns stock and procurement records; work orders reference parts by ID; state changes are authorized/audited; unavailable inventory does not imply a purchase or repair completion.
- **Suggested verification:** Isolated DB tests for stock concurrency, duplicate receipt/issue, tenant isolation, failed supplier workflow, and repair clearance.
- **Relevant paths:** `backend/src/modules/maintenance/`, future inventory/procurement module, `backend/src/modules/inspections/`.

#### FI360-TEST-001 — Restoring actionable lint and browser-E2E verification

- **Priority:** HIGH
- **Affected domain:** Cross-domain testing and release readiness
- **Affected architecture layer:** Experience, Platform Governance
- **Governing requirement:** Manual P3/P8 and Definition of Done; testing checklist.
- **Dependencies:** Browser test prerequisites and owner-approved staging domains for cross-site checks.
- **Expected result:** Source lint is actionable, generated artifacts are excluded, current browser workflows have a reproducible result.
- **Acceptance criteria:** Scope ESLint away from generated Playwright reports; resolve current source lint errors without broad unrelated cleanup; rerun the latest failing Playwright scenario; separate local isolated behavior from staging/browser cookie proof.
- **Suggested verification:** Frontend `npm test`, `tsc --noEmit`, lint, Playwright isolated memory runner, and approved staging browser check.
- **Relevant paths:** `frontend/eslint.config.mjs`, `frontend/playwright.config.ts`, `frontend/vitest.config.ts`, `frontend/e2e/`, `tasks.md`.

#### FI360-AUTH-001 — Completing password-reset delivery

- **Priority:** MEDIUM
- **Affected domain:** Platform & Tenant Core
- **Affected architecture layer:** Experience, Integration, Platform Governance
- **Governing requirement:** Production-quality error/delivery handling; security-by-default.
- **Dependencies:** Select and approve an email provider and secure credential storage.
- **Expected result:** Password-reset tokens reach users through a secure delivery channel rather than an undisclosed server-side value.
- **Acceptance criteria:** Generic responses continue to prevent account enumeration; token remains single-use/hashed/expiring; provider errors are observable without logging reset tokens; delivery/retry behavior is documented.
- **Suggested verification:** Isolated auth tests for delivery success/failure, one-time consumption, expiry, and no token leakage.
- **Relevant paths:** `backend/src/modules/auth/auth.service.ts`, `backend/src/modules/auth/auth.routes.ts`, `backend/src/config/env.ts`.

### Medium-Priority Improvements

#### FI360-OPS-002 — Completing Fuel and Tyre lifecycle data

- **Priority:** MEDIUM
- **Affected domain:** Fuel Intelligence; Tyre Intelligence; Fleet & Asset Management
- **Affected architecture layer:** Business Domains, Data, Intelligence
- **Governing requirement:** Stage 3 domain responsibilities and manual P2/P7.
- **Dependencies:** FI360-ARCH-001 and FI360-API-001.
- **Expected result:** ID-linked fuel/tyre histories and operational measures suitable for later finance integration.
- **Acceptance criteria:** Replace plate-only links with canonical references; define lifecycle/status histories and valid state changes; link fuel to trip/driver where applicable; define KPI ownership/formulas; do not claim payment/reconciliation before P0/P1.
- **Suggested verification:** Tenant/object-level tests, duplicate/idempotency tests, lifecycle and historical-record tests.
- **Relevant paths:** `backend/src/modules/fuel/`, `backend/src/modules/tyres/`, `backend/src/modules/transport/`.

#### FI360-ECOSYS-001 — Establishing Partner & Ecosystem domain boundaries

- **Priority:** MEDIUM
- **Affected domain:** Partner & Ecosystem Intelligence; Workshop; Inventory & Procurement
- **Affected architecture layer:** Business Domains, Integration, Data
- **Governing requirement:** Domain 16; Stage 5 says model now and activate marketplace later.
- **Dependencies:** FI360-ARCH-001 and approval of partner ownership/visibility.
- **Expected result:** Formal partner master/capability/coverage/contract/SLA/rate-card boundary separate from supplier procurement.
- **Acceptance criteria:** Define tenant ownership, partner identity, capability and geographic references, contracts/compliance, integration contracts, and future portal trust boundaries; explicitly defer marketplace and settlement to P3.
- **Suggested verification:** Domain ownership review and tenant/partner authorization test plan.
- **Relevant paths:** Future partner module; `backend/src/modules/organization/`, future inventory module, governing Word documents.

#### FI360-DOC-001 — Adopting one canonical architecture and task-document structure

- **Priority:** MEDIUM
- **Affected domain:** Platform Governance
- **Affected architecture layer:** Platform Governance
- **Governing requirement:** Governing documents adoption and architecture decision control.
- **Dependencies:** Owner decision on canonical tracker path and derived-document maintenance.
- **Expected result:** One consistent source for architecture, agent instructions, and progress status without destroying historical tasks.
- **Acceptance criteria:** Keep the two original Word documents unchanged; reconcile legacy PRD/architecture wording to approved 16/7 interpretation; designate `task.md` or `tasks.md`; update agent guidance only after approval; link derived docs to source sections.
- **Suggested verification:** Review relative links and cross-document consistency; confirm no duplicated or contradictory requirement.
- **Relevant paths:** `AGENTS.md`, `README.md`, `docs/architecture.md`, `docs/prd.md`, `tasks.md`, `task.md`, `docs/audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md`.

### Low-Priority Enhancements

#### FI360-INT-001 — Adding provider-agnostic telematics ingestion

- **Priority:** LOW for integration breadth; the current misleading “Live” UI correction is covered by FI360-FE-001.
- **Affected domain:** Telematics & IoT
- **Affected architecture layer:** Integration, Data, Intelligence
- **Governing requirement:** Stage 4 and manual P5.
- **Dependencies:** API/event/security contracts; provider commercial selection and secret-management approval.
- **Expected result:** External provider → raw integration data → normalized FI360 records → authorized domain consumers.
- **Acceptance criteria:** Provider-specific auth/mapping confined to adapters; webhook verification and persistence; raw/normalized separation; explicit pending/failure/retry; replacement provider does not change domain entities.
- **Suggested verification:** Adapter contract tests, signature verification tests, replay/duplicate tests, and provider outage recovery.
- **Relevant paths:** `backend/src/modules/vehicle/vehicle.model.ts`, `frontend/src/app/(dashboard)/dashboard/telematics/page.tsx`, future integration module.

### Future-Phase Capabilities

#### FI360-FIN-001 — Implementing P1–P3 payment capabilities after P0 approval

- **Priority:** NOT YET DUE
- **Affected domain:** Financial Services layer, Finance & Commercial Intelligence, Partner & Ecosystem
- **Affected architecture layer:** Financial Services, Integration, Data, Platform Governance
- **Governing requirement:** Payment P1/P2/P3 sequence.
- **Dependencies:** FI360-PAY-001 plus provider, commercial, and regulatory approvals.
- **Expected result:** Incremental P1 collection/billing, then P2 rails/settlements, then P3 marketplace/embedded finance.
- **Acceptance criteria:** Track each priority independently; verified callbacks, immutable history, allocation, reconciliation, maker-checker controls, currency support, and provider-specific contracts must pass before any production payment claim.
- **Suggested verification:** Provider sandbox contract tests are not production proof; require reconciliation tests, failure/recovery tests, security review, and approved staged operational sign-off.
- **Relevant paths:** Future financial-services module; governing Word documents.

#### FI360-INTEL-001 — Building Finance, KPI, AI, and Executive Intelligence

- **Priority:** NOT YET DUE
- **Affected domain:** Finance & Commercial Intelligence; AI & Decision Intelligence; Executive Intelligence
- **Affected architecture layer:** Business Domains, Financial Services, Intelligence, Data
- **Governing requirement:** Stages 5–6; manual P7.
- **Dependencies:** Normalized domain data, approved KPI dictionary, financial event/ledger contracts, and AI guardrails.
- **Expected result:** Traceable operational/financial KPIs, alerts, recommendations, and executive actions based on tenant-isolated source data.
- **Acceptance criteria:** Formulas are owned once; source lineage and tenant scope are queryable; predictions expose fallback/confidence honestly; static sample metrics are not represented as customer facts.
- **Suggested verification:** Formula tests, data-lineage checks, authorization/isolation tests, and workflow end-to-end verification.
- **Relevant paths:** `frontend/src/app/(dashboard)/dashboard/analytics/page.tsx`, `frontend/src/app/(dashboard)/dashboard/costs/page.tsx`, `backend/src/modules/ai/`.

## Next Steps

1. **Task ID:** `FI360-SEC-001`
   - **Action:** Resolve and implement logout revocation behavior so a failed revoke cannot leave a session silently usable after the client exits.
   - **Reason:** The isolated auth test confirms the existing session is accepted after forced revocation failure; this is the most immediate security prerequisite.
   - **Dependencies:** None; product/security owner decision on outage behavior.
   - **Expected outcome:** Honest logout state and safe server-side session lifecycle.
   - **Completion criteria:** Updated 500/503/recovery behavior plus isolated regression proving stale session rejection after recovery.

2. **Task ID:** `FI360-ARCH-001`
   - **Action:** Approve tenant-versus-organization semantics, master-data ownership, and the 16 domain boundaries.
   - **Reason:** All future data schemas and payment scopes depend on a stable ownership model.
   - **Dependencies:** Product/architecture approval.
   - **Expected outcome:** Agreed identity, uniqueness, relationship, and historical-data rules.
   - **Completion criteria:** Approved architecture decision and mapping of current models to target domain owners.

3. **Task ID:** `FI360-ARCH-002`
   - **Action:** Approve the durable audit/event contract and failure-recovery approach.
   - **Reason:** Cross-domain workflows and Payment P0 require traceability, retries, and independent consumers.
   - **Dependencies:** FI360-ARCH-001.
   - **Expected outcome:** Event/audit design for tenant/source identity, idempotency, retention, retries, and outbox behavior.
   - **Completion criteria:** Reviewed event catalog and testable failure/replay acceptance criteria.

4. **Task ID:** `FI360-PAY-001`
   - **Action:** Design and approve the P0 Payment & Financial Services boundary and model; do not begin P1 rails yet.
   - **Reason:** Architecture explicitly requires payment foundation before core architecture is frozen.
   - **Dependencies:** FI360-ARCH-001, FI360-ARCH-002, finance/ledger and currency decisions.
   - **Expected outcome:** Provider-agnostic P0 data/API/security plan.
   - **Completion criteria:** Approved model covers tenant, currency, source references, idempotency, audit, secret storage, and later P1–P3 gates.

5. **Task ID:** `FI360-API-001`
   - **Action:** Standardize domain APIs, error contracts, versioning, references, and contract-test rules.
   - **Reason:** Prevent future domains from depending on direct cross-collection access and non-existent UI-only endpoints.
   - **Dependencies:** FI360-ARCH-001 and FI360-ARCH-002.
   - **Expected outcome:** Stable, documented, tenant-scoped domain contracts.
   - **Completion criteria:** API/event contract conventions are approved and current transport/inspection boundaries are mapped.

6. **Task ID:** `FI360-FE-001`
   - **Action:** Replace false-positive local mutation success, static live metrics, and untruthful fallback flags.
   - **Reason:** Operators must not mistake sample or non-persisted values for company records.
   - **Dependencies:** None for honest errors/labels; API contracts for fully live replacements.
   - **Expected outcome:** Server-confirmed operations and visibly stale/offline read states.
   - **Completion criteria:** Failure-path frontend tests prove no success toast/state mutation without backend confirmation.

7. **Task ID:** `FI360-CORE-001`
   - **Action:** Implement Commercial/Customer and Freight/Cargo domain foundations and the source-order-to-trip contract.
   - **Reason:** Required Stage 2 path is missing; existing trips are disconnected from customer demand.
   - **Dependencies:** Approved domain and API contracts.
   - **Expected outcome:** Traceable order/cargo/dispatch workflow.
   - **Completion criteria:** Isolated end-to-end order-to-trip tests with tenant and object-authorization assertions.

## Development Milestones

### 1. Foundation

- **Status:** IN PROGRESS
- **Completed tasks:** Authentication/session registry, role middleware, organization membership, request protection, runtime configuration, and some isolated security tests.
- **Remaining tasks:** FI360-SEC-001, FI360-ARCH-001, FI360-ARCH-002, FI360-PAY-001, audit, master data, entitlements, and API/event backbone.
- **Dependencies:** Owner decisions on tenant model, audit/event strategy, payment boundary.
- **Exit criteria:** Tenant and master-data ownership approved; audit/event contracts durable; logout behavior safe; P0 payment foundation approved; API security/contract standards tested.

### 2. Core Operations

- **Status:** IN PROGRESS
- **Completed tasks:** Basic Fleet CRUD, Driver records/assignment, Transport trip CRUD, Workshop maintenance, and eDVIR safety slice.
- **Remaining tasks:** FI360-CORE-001 and canonical transport references/full demand, freight, delivery, and POD lifecycle.
- **Dependencies:** Foundation domain/API contracts.
- **Exit criteria:** Customer demand can be accepted, planned, dispatched, executed, delivered, and recorded with tenant-safe IDs and authorized state transitions.

### 3. Operational Intelligence

- **Status:** IN PROGRESS
- **Completed tasks:** Basic workshop, tyre, fuel, driver, and inspection records; driver defect/work-order/vehicle safety pathway.
- **Remaining tasks:** FI360-OPS-001, FI360-OPS-002, inventory/procurement, maintenance capacity/labor/parts, and downtime event flow.
- **Dependencies:** Master-data, event, and domain API contracts.
- **Exit criteria:** Breakdown-to-repair and parts replenishment workflows complete; fuel/tyre/driver data linked to actual operations.

### 4. Integration and Money

- **Status:** NOT STARTED
- **Completed tasks:** Explicit API origin configuration exists; no telematics/provider or payment adapter is complete.
- **Remaining tasks:** FI360-INT-001, P1 payments/billing after FI360-PAY-001, and financial integration.
- **Dependencies:** P0 foundation, integration contracts, provider/compliance selection.
- **Exit criteria:** Provider-independent normalized interfaces, verified webhooks, idempotent payment lifecycle, reconciliation, and safe retries.

### 5. Finance and Ecosystem

- **Status:** NOT STARTED
- **Completed tasks:** None independently verified for finance or formal partner management.
- **Remaining tasks:** FI360-ECOSYS-001, FI360-FIN-001, Finance & Commercial Intelligence, partner master/contracts/scorecards, additional rails as approved.
- **Dependencies:** Payment P0/P1, normalized operating costs/revenue, partner-domain decision.
- **Exit criteria:** Ledger and allocations reconcile; partner domain is distinct from procurement; financial and partner KPIs use governed definitions.

### 6. AI and Executive Intelligence

- **Status:** NOT STARTED
- **Completed tasks:** Maintenance-prediction route and limited AI integration exist but do not complete this milestone.
- **Remaining tasks:** FI360-INTEL-001 and traceable AI/Executive workflows.
- **Dependencies:** Normalized operational/financial data, KPI dictionary, event pipeline, AI guardrails.
- **Exit criteria:** Approved KPIs and alerts are reproducible; AI insight lineage and confidence are visible; recommendations lead to tracked domain actions.

## Decisions and Blockers

- **Approval needed:** Canonical task tracker (`task.md` vs `tasks.md`); tenant/organization separation; domain/service boundary; audit/event/outbox design; P0 ledger/currency/provider/account model; KPI formulas; partner scorecard and embedded-finance/regulatory scope.
- **Technical blocker:** Logout revocation failure can leave an active session; resolve before treating logout as secure during database outages.
- **Technical blocker:** No payment P0 or event/audit foundation exists.
- **Technical blocker:** Frontend lint fails; generated Playwright output is included in the repository-wide lint traversal.
- **Unverified:** Actual production browser cookie behavior, staging, deployment settings, production data, file access, background jobs, operational monitoring, backup/restore.
- **External dependencies:** Payment providers, email delivery, telemetry vendors, licensing, partner contracts, provider credential storage.
- Do not add provider-specific payment flows, tenant migrations, accounting rules, or embedded-finance behavior without the decisions above.

## Testing and Verification Checklist

- [x] Backend TypeScript check (`npm.cmd --prefix backend run lint`).
- [x] Frontend TypeScript check (`Set-Location frontend; .\node_modules\.bin\tsc.cmd --noEmit`).
- [x] Frontend Vitest: 42 tests passed.
- [x] Backend schema suite: 20 checks passed.
- [x] Backend body-parser suite: 4 checks passed.
- [x] Isolated MongoDB authentication: 35 assertions passed; logout failure remains a finding.
- [x] Isolated MongoDB authorization/tenant security: 33 assertions passed.
- [x] Isolated MongoDB organization user management: 28 assertions passed.
- [x] Isolated MongoDB driver portal/eDVIR/maintenance/dispatch suite exited successfully.
- [ ] Repository-wide frontend ESLint passes (current: 254 errors and 2,880 warnings, including generated report assets).
- [ ] Source-only frontend ESLint passes (current: 15 errors and 55 warnings).
- [ ] Current isolated Playwright E2E passes (latest historical tracker run failed).
- [ ] Production/staging cookie acceptance tested in real browser on approved origins.
- [ ] API contract tests cover every endpoint and role/resource operation.
- [ ] Object-level access tests cover every detail, update, delete, file, analytics, and administrative endpoint.
- [ ] Cross-domain order-to-cash, freight-to-trip, breakdown, procurement, and partner workflows pass end to end.
- [ ] Database integrity/uniqueness and historical-record tests cover each domain.
- [ ] Concurrency and idempotency pass beyond current inspection-submission coverage.
- [ ] Audit trails are verified for every sensitive action.
- [ ] Payment idempotency, callback verification, immutable history, allocation, reconciliation, and failure recovery pass.
- [ ] Failure/recovery tests cover database, provider, email, event consumer, and browser network interruption.
- [ ] Staging readiness and production operational sign-off are complete.

## Task Maintenance Rules

1. Update `task.md` whenever meaningful project work is completed or new work is identified.
2. Never mark a task complete without implementation evidence and appropriate verification.
3. Preserve completed historical tasks.
4. Do not silently remove outstanding tasks.
5. Update dependencies and milestone status when development sequencing changes.
6. Clearly identify architectural decisions requiring approval.
7. Do not classify future-phase capabilities as overdue.
8. Reference the governing FI360 documents when creating new tasks.
9. Consult `task.md` before starting a new feature.
10. Keep the tracker consistent with the actual repository state.
11. Separate implementation completion from testing and production readiness.
12. Never use the task tracker as a substitute for the governing architecture documents.

## Architecture Decision Record Preparation

Seven **PROPOSED** Architecture Decision Records were prepared for owner review. They document recommendations, not approved decisions or completed implementation. All existing task IDs, statuses, acceptance criteria, dependencies, and verification evidence above remain unchanged.

| ADR | Proposed decision | Related task(s) |
|---|---|---|
| [ADR-001 — Tenant and Organization Architecture](docs/architecture/decisions/ADR-001-tenant-and-organization-architecture.md) | Distinguish SaaS Tenant from operating Organization, preserve existing `organizationId` compatibility, and stage any migration. | `FI360-ARCH-001`, `FI360-PAY-001` |
| [ADR-002 — Domain Boundaries and Service Architecture](docs/architecture/decisions/ADR-002-domain-boundaries-and-service-architecture.md) | Preserve the 16 domains and seven layers; propose a bounded modular monolith as a transitional architecture. | `FI360-ARCH-001`, `FI360-API-001`, `FI360-CORE-001` |
| [ADR-003 — Audit, Events, and Transactional Outbox](docs/architecture/decisions/ADR-003-audit-events-and-transactional-outbox.md) | Separate append-only audit evidence from domain events; propose transactional outbox and idempotent consumers. | `FI360-ARCH-002`, `FI360-API-001`, `FI360-OPS-001` |
| [ADR-004 — Payment and Financial Services P0 Foundation](docs/architecture/decisions/ADR-004-payment-and-financial-services-p0.md) | Propose normalized provider-agnostic P0 foundations and retain P0→P1→P2→P3 sequencing; no payment provider is implemented. | `FI360-PAY-001`, `FI360-ARCH-001`, `FI360-ARCH-002` |
| [ADR-005 — Operational Identity and Lifecycle Standards](docs/architecture/decisions/ADR-005-operational-identity-and-lifecycle-standards.md) | Use stable domain IDs, scoped uniqueness, append-only lifecycle history, and limited historical display snapshots. | `FI360-ARCH-001`, `FI360-API-001`, `FI360-CORE-001`, `FI360-OPS-002` |
| [ADR-006 — KPI, Analytics, and AI Governance](docs/architecture/decisions/ADR-006-kpi-analytics-and-ai-governance.md) | Propose domain-owned KPI definitions, lineage/freshness labels, truthful fallbacks, and advisory AI with provenance. | `FI360-FE-001`, `FI360-INTEL-001`, `FI360-ARCH-002` |
| [ADR-007 — Canonical Task Tracker and Documentation Governance](docs/architecture/decisions/ADR-007-canonical-task-tracker-and-documentation-governance.md) | Recommend `task.md` as the active roadmap and preserve `tasks.md` as history, subject to owner approval and later instruction update. | `FI360-DOC-001` |

### Decisions Pending Owner Approval

- Whether the proposed Tenant/Organization hierarchy and cross-organization sharing defaults in ADR-001 are acceptable.
- Whether a bounded modular monolith is acceptable as a transitional step toward the governing standalone/connectable domain requirement (ADR-002).
- Audit scope/retention, event envelope, transaction/outbox guarantees, retry/dead-letter policy, and broker/relay choice (ADR-003).
- Payment/ledger accounting ownership, currency precision, provider/account ownership, permissions, secrets, and launch-market compliance (ADR-004).
- Identifier uniqueness scopes, transfer/history behavior, snapshot policy, and unresolved-record migration (ADR-005).
- KPI owners/formulas, freshness and data labels, AI processing/guardrails, and human-approval boundaries (ADR-006).
- The canonical tracker and status of existing `tasks.md`; `AGENTS.md` continues to instruct contributors to update `tasks.md` unless separately authorized to change it (ADR-007).

No implementation task is marked complete by ADR preparation. Wait for explicit owner approval before changing code, schemas, APIs, deployment, `AGENTS.md`, or historical task records.
