# ADR-005: Operational Identity and Lifecycle Standards

- **ID:** ADR-005
- **Status:** PROPOSED — requires explicit owner approval
- **Date:** 2026-11-09
- **Related tasks:** [FI360-ARCH-001](../../../task.md#fi360-arch-001--approving-tenant-organization-and-master-data-ownership), [FI360-API-001](../../../task.md#fi360-api-001--standardizing-domain-api-contracts), [FI360-CORE-001](../../../task.md#fi360-core-001--building-commercialcustomer-and-freightcargo-foundations), [FI360-OPS-002](../../../task.md#fi360-ops-002--completing-fuel-and-tyre-lifecycle-data)
- **Governing sources:** [Architecture Mapping, Domain 02 and operational workflows](../../FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx); [Developer Manual, Golden Rules and P2/P3](<../../FI360 Developer Instructio1.docx>); [eDVIR workflow](../../inspections-edvir.md); [compliance audit](../../audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)

## Context and Problem Statement

The target business cycle links vehicles, drivers, trips, freight, work orders, tyres, fuel, inventory, partners, costs, and financial records. The audit found mixed identity practices: some references use IDs, while trips, fuel, and tyres retain plate/name strings as operational associations. Display values change over time, and uniqueness constraints currently include globally unique VIN/licence fields. FI360 needs canonical IDs and explicit history without losing historical display context or making unjustified tenant/index migrations.

## Governing FI360 Requirements

- Domain 02 supplies common master data; all other domains reference master data by ID.
- P2 requires transactional ownership/context, timestamps, immutable status history, currency on monetary records, and source-module/entity references where applicable.
- Domain 03 owns the vehicle lifecycle; Domains 04–06 own customer/order/freight/trip lifecycles; operational domains own their own records.
- History is immutable; changing or retiring master data must not rewrite completed operational history.
- Tenant and organization scope are enforced for all queries and references.

## Architectural Options Considered

1. **Use display values (registration plate, name, external number) as primary foreign keys.** Human-readable and convenient, but mutable, non-unique across organizations, and unsafe for reassignment/history.
2. **Use stable domain IDs for relationships and snapshots for historical presentation.** Preserves identity and history; requires explicit lookup contracts and limited intentional denormalization.
3. **Use a global ID only, with no scope-aware uniqueness.** Simplifies references but does not prevent duplicate/ambiguous business identifiers or tenant data leakage.
4. **Make every natural identifier globally unique.** Easy indexing but can block independent tenants from registering the same identifier and does not reflect ownership semantics.
5. **Hard-delete replaced/retired operational records.** Simplifies current state but destroys audit, cost, compliance, and analytical history.

## Recommended Decision (Proposed)

Adopt **Option 2**:

- Each domain aggregate receives a stable immutable FI360 ID. APIs and cross-domain references use this ID plus verified tenant/organization scope.
- Canonical references: Trip → `freightOrderId`/consignment IDs where applicable, `vehicleId`, `driverId`, route/location IDs; FuelTransaction → `vehicleId`, `driverId`, optional `tripId`, station/reference IDs; Tyre asset/fitment → tyre ID, vehicle ID, axle/position and effective dates; WorkOrder → vehicle ID and optional inspection/defect/parts/partner references; future Freight/Load/Consignment → customer/order/location/vehicle/driver IDs. Optional relationships are explicit, not inferred from names.
- Human-readable identifiers (plate, driver display name, invoice number, consignment number) remain attributes or governed business numbers. They are never used as the primary relationship key.
- Use a **display snapshot** only when required to preserve what a user saw at a point in time or to render a historical document after source attributes change. A snapshot is labeled as historical presentation data and is not authoritative for current ownership or authorization. The stable ID remains alongside it.
- Domain 02 or the owning master-data domain governs shared reference lists. A domain references the master record by ID and does not create local duplicate reference definitions.
- Uniqueness is scoped to the real business rule: tenant/organization plus normalized identifier where identifiers are tenant-specific; globally unique only when an authoritative external standard truly guarantees global identity and the product owner approves collision behavior. VIN/chassis and driver licence scoping must be decided after reviewing jurisdiction and duplicate handling; do not silently change current indexes.
- Lifecycle transitions are owned and validated by the owning domain. Store append-only state history with actor, time, reason, source, and correlation ID. Current status is a projection/current field maintained consistently with its history.
- Retire/inactivate master entities rather than deleting records referenced by history. Corrections append a change/history entry; completed trip, inspection, invoice, and payment evidence is not silently rewritten.
- Preserve original vehicle/registration snapshots already used by inspection-originated work orders; retain the ID and historical snapshot together.

## Rationale

Stable IDs make relationships resilient to plate/name changes, transfers, and duplicate labels. Historical snapshots preserve legibility without pretending the snapshot is current master data. Scope-aware uniqueness protects tenant independence while allowing legitimate jurisdiction-specific global identifiers where explicitly justified. Lifecycle ownership prevents one domain from changing another domain's state directly.

## Consequences and Trade-offs

- Cross-domain workflows require service/API resolution and may require migration from plate/name fields to IDs.
- Snapshots introduce bounded duplication; allow only for display/audit purposes with explicit source timestamp and authoritative ID.
- Historical rows may remain unresolved where reliable identity cannot be inferred. Do not guess/link by plate alone during migration.
- Uniqueness and normalization rules vary by entity and jurisdiction; a single global index policy is not appropriate.
- State history and current-state projection must remain consistent under concurrent updates; version checks or transactional state changes may be required.

## Security and Tenant-Isolation Implications

- Resolve every referenced ID within the verified tenant and required organization scope; reject cross-tenant references and unauthorized cross-organization references.
- Do not authorize based on a snapshot, plate, name, provider reference, or client-supplied tenant ID.
- Reference lookups return only permitted attributes. Cross-domain services enforce permissions, not merely existence.
- Tenant-scoped uniqueness keys include tenant/organization context where the approved business rule demands it.
- Historical data remains access-controlled under its owner, including after a vehicle/driver/organization transfer.

## Data-Model and API Implications

- API schemas accept stable IDs for relationships and validate them through the owning domain's contract. Client display text is not accepted as a substitute.
- Mutable natural identifiers require normalization, scope definition, index strategy, and collision handling.
- Proposed state-history records include aggregate ID/version, prior and new state, reason, actor, event time, source, and correlation.
- Snapshots are immutable, minimal, clearly named (e.g. registration-at-event), and carry the referenced canonical ID plus capture time.
- Migration inventories records by domain and match confidence. Only deterministic matches may be backfilled; ambiguous/unmatched entries remain flagged for review.
- Ensure trip and financial sources include source domain/entity identifiers for traceability and later ledger allocation.

## Cross-Domain Implications

Fleet owns vehicle identity and lifecycle; Driver Intelligence owns driver identity/compliance; Transport owns trip execution and links to orders, vehicle, driver, and route; Commercial/Freight own customer demand and cargo; Workshop owns work order/defect repair; Tyre owns tyre/fitment lifecycle; Fuel owns fuel transactions; Inventory owns stock/procurement; Finance/Financial Services own financial source/posting relationships; Partner owns partner/job identity. A downstream domain consumes references and snapshots, but does not become owner of upstream master data.

## Implementation Sequence

1. Approve tenant/organization scope and identity/uniqueness rules (ADR-001).
2. Inventory models, indexes, IDs, strings, histories, consumers, and data quality; classify each relation as canonical ID, optional reference, or historical snapshot.
3. Define common ID/reference/lifecycle/API patterns and test cross-tenant rejection.
4. Add canonical IDs to new workflows and version contracts; retain existing display fields during compatibility.
5. Migrate only deterministic records with dry-run reports and reversible compatibility; quarantine ambiguous histories.
6. Convert fuel/tyre/trip and freight/workshop workflows incrementally; preserve safety and invoice histories.
7. Remove legacy string-based relationship dependencies only after measured consumer migration and approval.

## Dependencies and Blockers

- ADR-001 Tenant/Organization and organization sharing rules.
- ADR-002 domain ownership and service APIs.
- FI360-API-001 contracts and FI360-CORE-001 / FI360-OPS-002 workflows.
- Existing data quality, identifier jurisdiction, retention, and unique-index impact have not been independently inventoried beyond the audit.

## Open Questions Requiring Owner Approval

1. Which natural identifiers are unique globally, per Tenant, per Organization, or only within a lifecycle?
2. How are vehicle transfers between organizations handled while preserving cost, compliance, and trip history?
3. Which display snapshots are legally/operationally required, and how should corrected source data appear in historical documents?
4. Should reassigned/deactivated drivers remain linkable to historical trips and inspections under the same authorization boundary?
5. What migration policy applies to records whose plate/name only matches multiple historical entities?
6. Which reference entities are Domain 02-owned versus owned by a specialist domain (e.g. customer/supplier records)?

## Verification Status and Decision Gate

- **Existing verified implementation:** maintenance and inspection use vehicle IDs for linked workflows; inspection work orders preserve registration snapshots; some trip/fuel/tyre records still rely on display identifiers.
- **Proposed architecture:** immutable domain IDs for relationships, explicit scoped uniqueness and lifecycle history, narrowly permitted display snapshots.
- **Future implementation work:** domain-by-domain schema/API migration after data inventory and decision approval.
- **Owner approval required:** natural-key scopes, transfers, snapshots, unresolved-history treatment, and ownership of master data. No schema/index/migration change is authorized by this PROPOSED ADR.
