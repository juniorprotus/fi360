# ADR-001: Tenant and Organization Architecture

- **ID:** ADR-001
- **Status:** PROPOSED — requires explicit owner approval
- **Date:** 2026-11-09
- **Related tasks:** [FI360-ARCH-001](../../../task.md#fi360-arch-001--approving-tenant-organization-and-master-data-ownership), [FI360-PAY-001](../../../task.md#fi360-pay-001--designing-the-p0-payment--financial-services-foundation)
- **Governing sources:** [Architecture Mapping, Domain 01 and Golden Rules](../../FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx); [Developer Manual, Sections 2–5 and 10](<../../FI360 Developer Instructio1.docx>); [compliance audit](../../audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)

## Context and Problem Statement

FI360 requires multi-tenant SaaS isolation, subscription ownership, organization structure, and auditable records. The governing documents name Tenant, Organization, Branch, and related operating structures separately, and require every transaction to identify its owner, tenant, creator/modifier, and time. The current backend uses `organizationId` as its effective access boundary; no separate Tenant model was found. It is not safe to silently equate SaaS billing ownership with an operating company or to add `tenantId` mechanically to every document without defining scope and migration rules.

## Governing FI360 Requirements

- Domain 01 owns tenants, users, organizations, branches, departments, roles, permissions, subscriptions, entitlements, audit, and governance.
- Domain 02 owns operating structure and shared master data; consumers reference governed master data by ID.
- P2 requires tenant and organization context plus creator/modified actor and timestamps on transactional records.
- P8 requires tenant and organization isolation in every query and least-privilege authorization.
- Payment P0 depends on explicit tenant ownership and audit semantics.

## Architectural Options Considered

1. **Organization is the tenant.** Retain the current organization as both the security boundary and SaaS account. Simple migration, but cannot naturally represent multiple operating companies under one subscription or explicitly separate billing ownership from legal/operational structure.
2. **Distinct Tenant with Organization as an owned operating entity.** Tenant is the SaaS account and primary isolation boundary; organizations represent companies/business units, with branches and depots underneath. Supports multi-organization accounts, but requires careful context resolution, migration, and membership/entitlement rules.
3. **Add `tenantId` to every stored record immediately.** Makes scope explicit, but may duplicate derivable context on global master data, immutable event payloads, and deeply nested records; a bulk backfill without a model can encode wrong ownership.
4. **No persistent tenant; resolve all scope through Organization at request time.** Minimizes new entities, but leaves subscription/account ownership and tenant-level governance implicit and complicates future multi-organization use.

## Recommended Decision (Proposed)

Adopt **Option 2** as the target model, subject to owner approval:

- **Tenant** is the SaaS account, security root, subscription/entitlement owner, and boundary for FI360 customer data.
- **Organization** is a legal or operating company/business unit owned by one Tenant. It is the current compatibility boundary for existing operational data and may remain one-to-one with Tenant for initial customers.
- **Branch** belongs to an Organization. **Depot, location, department, project, operating region, and cost centre** are governed organizational/master-data references with explicit parent/scope rules; do not assume a single rigid hierarchy where the source documents do not require one.
- A user receives explicit membership in a Tenant and authorized Organization scope(s). A role does not imply access to another Tenant or Organization.
- Cross-organization access is denied by default, even within a Tenant. Any approved shared record or workflow must use an explicit relationship, narrow service/API contract, permission, and audit trail. Cross-tenant business-partner exchange is contract-scoped and must never grant raw collection access.
- Preserve `organizationId` as a required compatibility and operating-scope identifier for existing organization-owned records. Resolve the owning Tenant through an authoritative Organization-to-Tenant relationship during transition.
- Persist both `tenantId` and `organizationId` on transactional records when both are part of the record's ownership/audit contract or when the record is independently queried by tenant. Do not add redundant `tenantId` fields indiscriminately to immutable embedded children or platform-global reference data. Every access must nevertheless carry and enforce a verified Tenant context; derived scope must be based on an authoritative owner record, never a client-supplied ID.
- Model reference-data scope explicitly (for example platform-global, tenant-shared, or organization-owned) and enforce read/write rules for each scope.

## Rationale

This reconciles the governing account/organization vocabulary with current organization-scoped operation. A distinct Tenant supports subscriptions, entitlements, and future multi-company customers without treating an organization name or branch as a security credential. Retaining `organizationId` avoids pretending that a safe migration has already happened. Explicit cross-organization sharing prevents the broader Tenant boundary from weakening current object-level isolation.

## Consequences and Trade-offs

- A Tenant-to-Organization relationship and membership/entitlement resolution become foundational platform responsibilities.
- Initial deployments can preserve one Tenant per existing Organization, but this is a migration mapping, not a permanent assumption.
- Multiple organizations under one Tenant introduce explicit organization selection and permission scope.
- Some reference data can be global or tenant-shared; scope must be explicit, not inferred from a missing organization ID.
- Existing legacy records without organization ownership remain quarantined/unassigned, consistent with current security documentation; no automatic tenant assignment is approved.
- Account deletion, organization transfer, mergers, and data export/retention require separate lifecycle policies.

## Security and Tenant-Isolation Implications

- The authenticated session resolves Tenant membership server-side. Request bodies, query strings, and headers cannot establish Tenant or Organization ownership.
- Every resource query uses verified tenant context plus applicable organization/object authorization. Cross-tenant access is always denied absent a future explicitly approved platform-admin capability.
- Cross-organization sharing is opt-in, resource-specific, revocable, and auditable.
- Cache keys and asynchronous jobs include verified Tenant and applicable Organization context; stale context must not survive account changes.
- Tenant identifiers are not secrets and do not replace authentication or authorization.

## Data-Model and API Implications

- Proposed entities/relationships: `Tenant 1..n Organization`; `Organization 1..n Branch`; subordinate locations/cost centres and other master data have explicit owner/scope references; memberships bind users to tenant/org scopes and roles.
- Organization becomes a tenant-owned record. Existing `organizationId` fields keep their meaning as operating-organization references.
- New transactional schemas follow P2 ownership, actor, timestamp, currency where monetary, and immutable history requirements. Scope is enforced in query/service helpers.
- Tenant onboarding and organization provisioning become Platform & Tenant Core APIs; master-data lifecycle APIs belong to Domain 02.
- Migration is staged: inventory and classify collections; establish organization-to-tenant mapping; backfill only unambiguous records under dry-run/reporting; quarantine missing/ambiguous ownership; verify indexes and two-tenant isolation; then enable new writes. No bulk rewrite or production migration is authorized by this ADR.

## Cross-Domain Implications

All 16 domains consume a verified tenant/organization context. Domain 02 owns organizational structure and shared reference data; other domains keep their own operational records and reference organization/master-data IDs. Billing and subscriptions are tenant-owned, while operational charges may additionally reference an organization, cost centre, trip, vehicle, customer, or partner as appropriate. Cross-domain workflows do not gain broader access merely because records share a tenant.

## Implementation Sequence

1. Obtain owner approval for tenant semantics, organization scope, sharing defaults, and migration policy.
2. Inventory existing `organizationId`, unique indexes, memberships, caches, event payloads, and organization creation flows.
3. Define authorization/context resolution and reference-data scope contracts; add two-tenant/two-organization test cases before schema migration.
4. Plan a reversible, dry-run, staged backfill; retain legacy `organizationId` semantics and quarantine ambiguous records.
5. Update domain APIs and new transactional schemas only after the migration plan is approved.
6. Design Payment P0 against the approved Tenant/Organization model; do not begin P1 rails in this ADR.

## Dependencies and Blockers

- Owner decisions on Tenant versus Organization, multi-organization membership, and shared reference-data policy.
- FI360-ARCH-002 for audit/event tenant context and FI360-API-001 for API contracts.
- FI360-PAY-001 depends on this decision.
- Existing data inventory and migration design are prerequisites to implementation; production data was not inspected.

## Open Questions Requiring Owner Approval

1. Is a Tenant a separately billed SaaS account, and may it contain multiple legal/operating Organizations?
2. Which roles may act across multiple Organizations within one Tenant, and must the user select an active Organization?
3. Which master data is platform-global, tenant-shared, or organization-owned?
4. Is any cross-organization sharing required at launch? If so, which records and with what revocation/audit behavior?
5. What is the approved migration/retention policy for legacy records with absent or ambiguous organization references?
6. Should tenant context be duplicated on each top-level transactional document as proposed, or derived from ownership for any specific domains?

## Verification Status and Decision Gate

- **Existing verified implementation:** organization-scoped auth and operational queries have isolated regression coverage; membership-less access fails closed. Existing records currently use `organizationId`.
- **Proposed architecture:** distinct Tenant root with Organization as operating entity; staged compatibility migration; explicit scope rules.
- **Future implementation work:** tenant model, membership changes, context enforcement, data classification and migration, plus coverage for every domain.
- **Owner approval required:** all questions above. No schema, API, migration, or code change is authorized by this PROPOSED ADR.
