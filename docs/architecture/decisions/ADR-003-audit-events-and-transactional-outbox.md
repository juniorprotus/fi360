# ADR-003: Audit, Events, and Transactional Outbox

- **ID:** ADR-003
- **Status:** PROPOSED — requires explicit owner approval
- **Date:** 2026-11-09
- **Related tasks:** [FI360-ARCH-002](../../../task.md#fi360-arch-002--establishing-durable-audit-and-event-contracts), [FI360-API-001](../../../task.md#fi360-api-001--standardizing-domain-api-contracts), [FI360-OPS-001](../../../task.md#fi360-ops-001--connecting-workshop-work-orders-to-inventory--procurement)
- **Governing sources:** [Architecture Mapping, Golden Rules and workflows](../../FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx); [Developer Manual, P2/P4/P8 and Definition of Done](<../../FI360 Developer Instructio1.docx>); [eDVIR workflow](../../inspections-edvir.md); [compliance audit](../../audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)

## Context and Problem Statement

The architecture requires immutable history, audit of sensitive actions, significant business events, and a vehicle-breakdown cascade spanning Fleet, Driver, Workshop, Inventory, Freight, Transport, Finance, Commercial, AI, and Executive Intelligence. The current eDVIR flow synchronously restricts vehicle safety, links a work order, and blocks dispatch, but there is no central audit service, event catalog, durable outbox, consumer retry, or cross-domain event history. Audit records and domain events serve different purposes and must not be conflated.

## Governing FI360 Requirements

- Every transaction carries owner, tenant, creator/modifier, and timestamps; sensitive actions are audited.
- P4 events identify tenant and source entity; producers document event payloads, consumers, and downstream effects.
- Events are past-tense business facts (recommended convention); consumers are independent so one failing consumer does not block others.
- History is immutable; corrections/reversals create new events/records.
- The breakdown cascade includes vehicle status/downtime, workshop/work order/parts, driver and trip exception, customer SLA/revenue risk, executive alert, and AI analysis.
- P8 requires least privilege, encryption, safe secret handling, and audit.

## Architectural Options Considered

1. **Synchronous service calls only.** Simple for immediate invariants but couples availability and loses notifications when a downstream service is unavailable.
2. **Publish directly to a broker after database write.** Allows asynchronous consumers but risks committing data without an event or publishing an event for a rolled-back write.
3. **Transactional outbox plus at-least-once delivery.** Persist domain change and event intent atomically; relay and consumers retry, using idempotency. Requires transaction-capable persistence and operational monitoring.
4. **Use audit logs as the event bus.** A single immutable table may help investigation but mixes security evidence with domain integration, payload retention, and consumer semantics.

## Recommended Decision (Proposed)

Adopt **Option 3** for domain events and keep the audit log as a distinct Platform & Tenant Core service:

### Audit record

- The Platform Governance service provides a centralized, append-only audit interface; domain owners decide which actions are auditable and supply verified actor/resource facts.
- Each record contains event time, actor identity/type, tenant and organization context where applicable, action, owning domain, resource type/ID, request/correlation ID, outcome, and a minimal redacted change summary.
- Audit entries are not updated/deleted through application APIs. Corrections are appended. Retention, legal hold, export, and eventual disposal require an approved policy; “immutable” means no in-place business correction, not an assumption that all personal data is retained forever.
- Never store passwords, tokens, provider secrets, full payment credentials, or unnecessary sensitive payload copies in audit records.

### Domain event envelope and ownership

- Domain owner publishes an event only after the owned business transition is valid. Event names are past-tense facts, e.g. `VehicleBreakdown`, `VehicleStatusChanged`, `WorkOrderCreated`, `PartsRequired`, `TripExceptionRaised`, and `InvoiceIssued`.
- Every event has an immutable `eventId`, event name, schema version, producer domain, source entity type/ID, tenant ID, organization ID when applicable, occurred/recorded timestamps, correlation/causation IDs, and a validated payload.
- Payloads carry IDs and only the data needed by authorized consumers; no provider credentials or unnecessary personal/payment data.
- Maintain a versioned event catalog with producer, schema, consumers, delivery/ordering expectations, permission context, retention, and failure handling.

### Outbox, delivery, and consumers

- Persist the domain state transition and its outbox record in the same MongoDB transaction. If atomicity cannot be guaranteed by the configured topology, do not claim reliable publication; fail the relevant state transition closed or use an explicitly approved alternative.
- A relay delivers outbox records at least once. Consumers persist an inbox/deduplication key such as `(consumer, eventId)` before effects; duplicate delivery must not duplicate a work order, payment, notification, or ledger posting.
- Retry transient failures with bounded exponential backoff and jitter; preserve attempt/error metadata. Exhausted events enter a monitored dead-letter state/queue with authorized replay and audit. Poison events do not block unrelated consumers.
- Define per-aggregate ordering only where the workflow needs it; do not promise global ordering. Consumers must handle out-of-order or stale events with aggregate version/state checks.
- Correlation and causation identifiers connect the audit trail and workflow; observability reports queue age, retry count, dead-letter count, and consumer health without logging secrets.
- Retention and deletion schedules for events, outbox, inbox, and audit data require data-classification/legal review and owner approval.

### Synchronous versus asynchronous behavior

Keep synchronous domain/service checks for immediate safety and authorization invariants. Use the outbox for independent downstream effects, notifications, projections, and intelligence. A consumer outage must never relax a safety restriction or make a failed downstream action look successful.

## Rationale

The outbox closes the database/broker dual-write gap while keeping domains independently reactive. Separate audit and event records meet distinct needs: audit answers who changed what and supports investigation; events communicate a domain fact for downstream processing. At-least-once delivery plus consumer idempotency is more realistic than promising exactly-once execution.

## Consequences and Trade-offs

- Requires MongoDB transaction-capable topology for atomic multi-document state/outbox writes; the repository already documents replica-set requirements for password-reset transactions.
- Introduces relay/consumer operations, event schema governance, retries, dashboards, replay permissions, and retention cost.
- Events are eventually delivered; user-facing interfaces must expose pending/retry states where relevant.
- Existing eDVIR/work-order cross-document workflow is not yet a full transactional workflow. Current restrictive safety behavior remains authoritative until a tested event migration proves otherwise.
- No event broker is selected by this ADR; a broker/relay mechanism is an implementation decision after reliability and deployment constraints are reviewed.

## Security and Tenant-Isolation Implications

- Producers derive tenant, organization, actor, and source IDs from verified request/domain state, never client-supplied scope.
- Consumers revalidate resource state and authorization before effects; event possession is not an authorization grant.
- Audit and event readers have separate least-privilege permissions. Financial, PII, and safety payloads are minimized and redacted.
- Cross-tenant events are rejected, quarantined, and alerted; dedupe keys include tenant/context where needed.
- Dead-letter replay and audit access are privileged and themselves audited.

## Data-Model and API Implications

- Proposed records: append-only audit entry; domain outbox envelope with delivery state; consumer inbox/dedupe record; event schema registry/catalog.
- Outbox payload schema is versioned independently from domain API request schemas. Breaking changes require a new version and migration/consumer compatibility plan.
- API/service response may be successful for the committed domain transition while asynchronous effects remain pending; APIs must not claim downstream completion until confirmed.
- Unique indexes enforce event ID and consumer/event deduplication. Retention cleanup must not remove undelivered/dead-lettered events.
- MongoDB transaction boundaries and retry semantics must be documented for each producer operation.

## Cross-Domain Implications

For the breakdown example: Driver eDVIR or an authorized Fleet/Workshop action records a defect/breakdown; the owning operation updates the vehicle safety state and writes `VehicleBreakdown`/`VehicleStatusChanged` plus outbox intent atomically. Consumers independently:

1. Workshop creates/updates a linked work order.
2. Inventory records a parts requirement and sourcing need.
3. Transport raises a trip exception and blocks dispatch according to the persisted safety state.
4. Driver receives a notification.
5. Freight/Commercial evaluates delivery, SLA, and revenue risk.
6. Finance records approved operational/financial facts through its owned contracts.
7. AI/Executive consumers update insights and alerts.

Existing verified behavior is the safety core: defect reports restrict/out-of-service vehicles, work-order repair review controls clearance, and dispatch checks the persisted vehicle status. No event-driven propagation to the listed downstream consumers is verified or implied by this proposal.

## Implementation Sequence

1. Approve audit ownership, retention/data minimization, event envelope, consistency, and failure policies.
2. Inventory sensitive actions and author the initial event catalog for existing workflows.
3. Verify MongoDB transaction topology and define a fail-closed policy if atomic state/outbox persistence is unavailable.
4. Implement a minimal outbox and one producer/consumer slice in isolated integration tests before broad rollout.
5. Migrate the breakdown/eDVIR slice while retaining synchronous dispatch safety checks.
6. Add consumer inbox/deduplication, retries, dead-letter/replay controls, metrics, and runbooks.
7. Expand to other domains only after idempotency, tenant, and recovery tests pass.

## Dependencies and Blockers

- ADR-001 tenant/organization ownership.
- ADR-002 domain boundaries and API contracts.
- MongoDB transaction-capable deployment design and a broker/relay choice.
- Legal/privacy decisions for audit and event retention, PII, and deletion/export requests.
- FI360-OPS-001 depends on reliable cross-domain parts/work-order contracts.

## Open Questions Requiring Owner Approval

1. What actions and fields must be audited, and what are retention/legal-hold periods by data class?
2. Does FI360 require a specific broker, or may an outbox relay begin with the existing MongoDB platform?
3. Which event consumers may be delayed, and which safety invariants must remain synchronous?
4. What is the approved maximum retry/age before dead-lettering, and who may replay?
5. Are audit/event corrections append-only forever, or subject to legally required redaction/disposal with retained tombstone evidence?
6. Which breakdown effects must be user-visible as pending versus eventually consistent?

## Verification Status and Decision Gate

- **Existing verified implementation:** inspection/vehicle records retain some safety history; isolated tests verify defect-to-work-order/clearance/dispatch behavior. Central audit/event/outbox services are absent.
- **Proposed architecture:** append-only audit service distinct from domain event stream; transactional outbox with at-least-once delivery and idempotent consumers.
- **Future implementation work:** event catalog, outbox, relay, consumer inboxes, retries, dead-letter monitoring, and breakdown migration.
- **Owner approval required:** audit scope/retention, broker strategy, transaction/failure policy, and event SLAs. No infrastructure or code change is authorized by this PROPOSED ADR.
