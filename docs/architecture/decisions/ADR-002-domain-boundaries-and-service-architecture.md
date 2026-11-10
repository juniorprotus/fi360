# ADR-002: Domain Boundaries and Service Architecture

- **ID:** ADR-002
- **Status:** PROPOSED — requires explicit owner approval
- **Date:** 2026-11-09
- **Related tasks:** [FI360-ARCH-001](../../../task.md#fi360-arch-001--approving-tenant-organization-and-master-data-ownership), [FI360-API-001](../../../task.md#fi360-api-001--standardizing-domain-api-contracts), [FI360-CORE-001](../../../task.md#fi360-core-001--building-commercialcustomer-and-freightcargo-foundations)
- **Governing sources:** [Architecture Mapping, domain map and seven layers](../../FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx); [Developer Manual, Sections 2–6 and P1/P3/P4](<../../FI360 Developer Instructio1.docx>); [architecture.md](../../architecture.md); [compliance audit](../../audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)

## Context and Problem Statement

The target architecture comprises 16 business domains operating across seven architecture layers. The current Express/Mongoose backend is a modular monolith with meaningful auth, organization, fleet, driver, workshop, inspection, tyre, fuel, transport, and AI modules, but several routes query other domains' models directly. Multiple target domains are absent. The design must preserve standalone-but-connectable ownership without prematurely splitting a small, incompletely implemented system into distributed services.

## Governing FI360 Requirements

- Each domain owns its data and business rules; other domains reference its entities by ID.
- Modules communicate through defined service interfaces/REST APIs; no direct cross-collection joins that bypass domain logic.
- The Developer Manual requires contract-first modules, normalized/versioned APIs, significant domain events, and independently deployable/connectable modules.
- The seven layers are Experience, Business Domains, Financial Services, Intelligence, Integration, Data, and Platform Governance.
- Payment & Financial Services is a cross-cutting layer/capability, not an additional business domain.

## Architectural Options Considered

1. **Continue current direct-model modular monolith.** Lowest immediate refactor cost, but preserves coupling and prevents ownership/contract guarantees.
2. **Modular monolith with enforced domain boundaries and contracts.** Keeps a single deployment and database initially while isolating domain models, application services, APIs, events, and tests.
3. **Split each domain into independently deployed microservices now.** Strong deployment isolation in theory, but imposes distributed transactions, network failure, operations, and consistency costs before domain contracts and data ownership are stable.
4. **Organize the system only by seven technical layers.** Clarifies shared infrastructure but obscures business ownership and risks treating a layer such as Financial Services as a domain.

## Recommended Decision (Proposed)

Adopt **Option 2** as the current implementation architecture. Maintain logical modules for the following 16 business domains; a domain may span or consume multiple layers, and a layer is not itself a business-domain count:

1. Platform & Tenant Core
2. Organization & Master Data
3. Fleet & Asset Management
4. Commercial & Customer Management
5. Freight & Cargo Management
6. Transport Operations
7. Driver Intelligence
8. Workshop Intelligence
9. Tyre Intelligence
10. Fuel Intelligence
11. Inventory & Procurement
12. Telematics & IoT
13. Finance & Commercial Intelligence
14. AI & Decision Intelligence
15. Executive Intelligence
16. Partner & Ecosystem Intelligence

The seven architecture layers remain:

1. Experience
2. Business Domains
3. Financial Services
4. Intelligence
5. Integration
6. Data
7. Platform Governance

Financial Services is a cross-cutting capability between financial source domains, the ledger/billing/payment functions, and external rails. It does not become Domain 17.

Using one deployment during the current stage is a proposed transitional sequencing decision, **not** a reinterpretation or permanent waiver of the governing standalone/connectable and independent-deployability target. If the owner does not approve this transition, the modular-monolith recommendation must be revisited before implementation; any approved transition needs explicit boundaries, extraction criteria, and a review point.

Boundary rules:

- Each domain owns its aggregate schemas, validation, lifecycle, authorization rules, and public/internal API contracts. Platform shared services (tenant context, authorization primitives, audit/event infrastructure, configuration) do not own operational domain business rules.
- A domain may read another domain's data only through its contract/application service or an explicitly defined read-model API. No importing another module's Mongoose model or querying its collection directly from route handlers.
- Synchronous internal service calls are appropriate for immediate invariant checks (for example, transport verifies vehicle safety and ownership at dispatch). Use stable contracts, not cross-domain persistence access.
- Publish domain facts for independent asynchronous reactions and projections; consumers cannot make the producer's transaction depend on their availability.
- Existing direct model dependencies are migration debt. Introduce contract facades and tests before replacing them; do not require a big-bang rewrite.
- Initially deploy the modules together. A domain can be extracted only when independent scaling, availability/security isolation, team ownership, provider boundary, or deployment cadence justifies the cost and its contract, data ownership, observability, and failure semantics are proven.

## Rationale

The modular monolith is the least risky way to honor the standalone-but-connectable architecture while preserving operational work already verified. Boundaries can be enforced in code and tests before distributing processes. Domain-first ownership prevents the seven-layer diagram from obscuring who owns entities or treating cross-cutting Payment as another domain.

## Consequences and Trade-offs

- A single deployment remains a shared operational failure domain until an extraction is justified.
- Developers must maintain module contracts and avoid importing persistence models across domains.
- Cross-domain read requirements may need synchronous service calls or carefully maintained projections; each has latency/freshness trade-offs.
- A domain's data remains physically in shared MongoDB initially; logical ownership, not collection placement alone, determines write authority.
- Independent deployability is a target property that requires versioned contracts, owned migrations, service observability, and compatibility—not simply a folder per domain.

## Security and Tenant-Isolation Implications

- Shared module contracts receive authenticated tenant/organization context from trusted middleware; callers cannot manufacture it.
- Service calls enforce resource-level authorization and same-tenant references at the owning domain boundary.
- Event consumers independently verify tenant context and permission to act; event payload presence is not authorization.
- Extracted services must preserve RBAC, tenant isolation, secrets handling, audit, and request protection; network location does not grant trust.

## Data-Model and API Implications

- Domain-owned aggregates expose IDs and stable API/service contracts; no consumer relies on another module's Mongoose document shape.
- Cross-domain relationships use stable entity IDs, with display snapshots only where historical rendering requires them.
- Public API versioning and internal contract versioning are explicit. Error shapes, pagination, idempotency, and authorization context are documented.
- Shared Platform primitives must not become a dumping ground for domain-specific data.
- A future service extraction transfers write ownership and migration responsibility to that service; avoid multi-writer collections.

## Cross-Domain Implications

Examples follow the governing workflows: Commercial owns customers/contracts/rates; Freight owns freight orders/consignments; Transport converts an authorized order into a trip; Fleet and Driver own their records; Workshop owns work orders; Inventory owns stock/procurement; Finance owns financial performance; Financial Services handles billing/payment/ledger capabilities; Integration owns provider adapters; Intelligence consumes normalized domain data. Events and service APIs connect these owners. The breakdown/eDVIR chain remains an operational safety invariant while its downstream notifications, inventory, SLA, revenue, and executive reactions become independent consumers.

## Implementation Sequence

1. Obtain approval for the 16 domains/seven layers and module ownership map.
2. Create a current-state dependency inventory and identify direct model imports/cross-collection access.
3. Define contract conventions and shared context/auth/error behavior (FI360-API-001).
4. Add domain-owned service facades and contract tests around current cross-domain reads; preserve current behavior.
5. Introduce event contracts/outbox for asynchronous cascades (ADR-003) after defining transaction guarantees.
6. Build missing Stage 2/3 domains with domain-owned APIs and IDs; do not create microservices merely to satisfy folder boundaries.
7. Evaluate extraction only against documented criteria and an approved operational business case.

## Dependencies and Blockers

- ADR-001 for tenant and organization context.
- ADR-003 for events and durable cross-domain asynchronous work.
- FI360-API-001 and owner confirmation of module boundaries.
- Missing domain capabilities and existing direct-model dependencies are known audit gaps.

## Open Questions Requiring Owner Approval

1. Is a modular monolith acceptable as the transitional implementation of standalone-but-connectable modules?
2. Are the proposed ownership assignments for Finance, Financial Services, Integration, and Platform shared capabilities acceptable?
3. Which synchronous cross-domain reads are required for safety/consistency, and which may be eventually consistent?
4. What objective scale, team, isolation, or availability criteria justify service extraction?
5. Should any domain be split into subdomains before its first implementation?

## Verification Status and Decision Gate

- **Existing verified implementation:** Express/Mongoose modular monolith; auth, operations, and the eDVIR-to-work-order-to-dispatch path have isolated tests.
- **Proposed architecture:** 16 domain owners with contracts inside a modular monolith; seven layers remain architecture dimensions, not domains.
- **Future implementation work:** Remove direct model access incrementally, document contracts, add missing domains and failure tests.
- **Owner approval required:** module map, transitional monolith, and extraction criteria. No code change or extraction is authorized by this PROPOSED ADR.
