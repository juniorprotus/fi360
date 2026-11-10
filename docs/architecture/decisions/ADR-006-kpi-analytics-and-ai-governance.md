# ADR-006: KPI, Analytics, and AI Governance

- **ID:** ADR-006
- **Status:** PROPOSED — requires explicit owner approval
- **Date:** 2026-11-09
- **Related tasks:** [FI360-FE-001](../../../task.md#fi360-fe-001--removing-misleading-fallback-success-and-sample-operations-data), [FI360-INTEL-001](../../../task.md#fi360-intel-001--building-finance-kpi-ai-and-executive-intelligence), [FI360-ARCH-002](../../../task.md#fi360-arch-002--establishing-durable-audit-and-event-contracts)
- **Governing sources:** [Architecture Mapping, Domains 13–15 and Intelligence layer](../../FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx); [Developer Manual, P7 and Definition of Done](<../../FI360 Developer Instructio1.docx>); [PRD](../../prd.md); [compliance audit](../../audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)

## Context and Problem Statement

The architecture defines an intelligence pipeline from normalized data through KPI, rules, AI/ML, alerts, recommendations, and management action. The audit found a maintenance prediction endpoint but no governed KPI dictionary, formula ownership, lineage, or production analytics source; cost/analytics screens contain fixed metrics, telematics is labeled “Live” with sample data, and an AI fallback returns a fixed prediction while reporting `isFallback: false`. FI360 must distinguish verified operational facts from samples, estimates, cached values, and model outputs.

## Governing FI360 Requirements

- Domain 13 owns financial performance and the equation `Revenue - Direct operating costs - Allocated costs = Contribution / Profitability`.
- Domain 14 transforms data → information → insight → prediction → recommendation → action.
- Domain 15 consolidates operational, maintenance, commercial, financial, and risk views.
- P7 defines each KPI once with formula and owning domain; compute from normalized tenant-isolated data; route through KPI → rules → AI/ML → alerts → recommendations → action.
- AI insights should be traceable to data and rules so operators can verify them.
- The PRD prohibits placeholder content and requires real persistence, meaningful feedback, and production-quality error handling.

## Architectural Options Considered

1. **Each dashboard defines its own metric and fallback values.** Fast, but produces inconsistent formulas and fabricated company-specific results.
2. **Domain-owned KPI catalog with shared calculation definitions and versioned lineage.** Preserves business ownership and consistent definitions, with governance overhead.
3. **Central analytics owns all operational formulas.** Simplifies dashboards but risks changing source-domain meanings and bypassing domain expertise.
4. **AI model outputs treated as authoritative facts.** Easy to display, but hides uncertainty, model version, missing data, and fallback behavior.
5. **Keep AI as advisory, traceable output over verified data.** Requires explainability and UX work but preserves operator judgment and auditability.

## Recommended Decision (Proposed)

Adopt **Option 2** with AI as an explicitly advisory layer:

- Every KPI has a stable key, display name, definition, formula/version, unit, time basis, owning domain, dimensional eligibility, source datasets/events, tenant-scope rule, refresh/freshness requirement, null/denominator behavior, and owner-approved interpretation.
- Domain owners define source semantics (e.g. trip completion, maintenance downtime, fuel record, invoice status). Finance & Commercial Intelligence owns financial measures and contribution/profitability formula composition. Executive Intelligence consumes governed outputs and cannot silently redefine them.
- A shared KPI catalog may publish definitions and common calculation code, but does not transfer source-data ownership away from domains. Dashboards, alerts, and reports consume the same versioned definition.
- Financial metrics derive from approved billing/ledger/allocation data and approved cost attribution, not from placeholder cards or unlinked operational amounts. The stated contribution equation is retained; allocation and accounting policy remain pending owner approval.
- Classify every displayed value as one of: `VERIFIED` (persisted and source-confirmed), `ESTIMATED` (calculation/model with stated inputs), `SAMPLE` (demonstration fixture), `CACHED_STALE` (last server result with capture time), or `UNAVAILABLE`. Labels must be visible where they affect decisions; sample data cannot appear as a customer’s live metrics.
- API errors and outages remain errors/unavailability. A fallback may preserve a visibly stale read-only view, but cannot return a success-shaped mutation, fake healthy system status, or unflagged fixed AI result.
- Each AI insight records model/provider/version, generated time, input data references/as-of time, applicable rules, output type, confidence/calibration method if meaningful, and fallback status/reason. Missing/low-confidence data yields an explicit “insufficient data” or review state, not an invented score.
- Keep the four intelligence levels distinct: descriptive and diagnostic calculations first, then predictive and prescriptive outputs only after validation. Predictions/recommendations are advisory; a human or authorized owning domain performs the state-changing action and records its outcome.
- Govern alerts with a rule owner, threshold/version, severity, suppression/deduplication policy, actionable destination, and closure/outcome history.

## Rationale

One canonical KPI definition and visible data provenance prevent contradictory financial/operational dashboards. Explicit sample/stale/unavailable states directly address false-success risk and the PRD’s zero-placeholder requirement. AI lineage and advisory boundaries let operators verify recommendations and avoid turning an unvalidated heuristic into an operational fact.

## Consequences and Trade-offs

- KPI catalog, formula versioning, lineage, data freshness, and quality checks add platform work.
- Historical recalculation after formula changes requires a documented version/cutover policy.
- Some dashboards may show unavailable/insufficient data rather than polished but fabricated numbers.
- Cross-domain analytics may be eventually consistent; freshness timestamps and accepted latency must be visible.
- Model confidence is meaningful only if calibrated; do not display a numeric confidence merely because a model emits a score.

## Security and Tenant-Isolation Implications

- KPI queries and derived datasets preserve tenant/org filters from source through caches, jobs, events, and exports.
- Aggregation must not leak cross-tenant counts or identifiable data through small cohorts or global benchmarks without approved anonymization and opt-in policy.
- AI prompts and provider requests minimize sensitive data and follow approved secret/data processing controls.
- Access to underlying source rows, financial values, model traces, and AI explanations is separately authorized; a dashboard's aggregate access does not imply raw-record access.
- Model and rule changes, overrides, alert actions, and consequential recommendations are auditable; provider secrets and sensitive prompts are excluded from logs.

## Data-Model and API Implications

- Proposed KPI definition metadata includes key/version, owner, formula, unit, dimensions, source contracts, freshness, status/data quality rules, and effective dates.
- KPI results include tenant/org, definition version, calculation window, value/unit, as-of time, provenance references, and quality/freshness classification.
- AI insight records include input references, model/rule versions, result, generated time, confidence semantics, fallback status, and action status.
- API responses distinguish actual zero from missing/unknown/unavailable and include `dataStatus`/freshness rather than silently defaulting to zero.
- Cache keys include user/tenant/org, KPI version, and query scope; identity changes invalidate protected derived results.
- Dashboard APIs must not claim a metric is “live” unless a source and freshness policy support that claim.

## Cross-Domain Implications

Operational domains own source events and definitions for their measurements; Finance owns cost/revenue allocation and profitability measures; Telematics provides normalized, provenance-bearing observations; AI consumes governed events/KPIs; Executive Intelligence aggregates approved results and directs actions back to the owning domain. Payment events and ledger/allocation records become financial sources only after verified P0/P1 implementation, not before.

## Implementation Sequence

1. Approve KPI owners, data classifications, freshness, AI advisory boundaries, and consequential-action rules.
2. Correct FI360-FE-001 behavior first: remove false “Live/Connected/operational” claims and fake health/AI success; display sample fixtures honestly.
3. Inventory all current metrics and identify exact source/formula or classify as sample/unavailable.
4. Establish KPI catalog and source lineage after normalized domain identities/events and, for finance, the approved P0 ledger.
5. Implement descriptive/diagnostic measures and tests before predictive claims; add model validation, drift and calibration only when applicable.
6. Add AI recommendations and executive actions with owner, authorization, audit, and outcome tracking.

## Dependencies and Blockers

- ADR-001 tenant model and ADR-002 domain ownership.
- ADR-003 event/audit/lineage strategy.
- FI360-PAY-001 before financial KPI claims based on ledger or payment data.
- FI360-INT-001 and future verified telematics for telemetry-dependent measures.
- Formal KPI/data dictionary, partner scorecard methodology, and AI guardrails are explicitly listed as manual Section 12 decisions.

## Open Questions Requiring Owner Approval

1. Who owns each operational and financial KPI, and who may approve formula changes?
2. What exact definitions, units, periods, exclusions, and denominators apply to cost/km, MTBF, MTTR, utilization, contribution, DSO, and partner performance?
3. What freshness thresholds qualify as “live,” and how long can cached data be shown?
4. Which external AI providers may process which data, and what retention/residency constraints apply?
5. What confidence/validation threshold permits predictive or prescriptive recommendations?
6. Which recommendations can trigger automation, and which require explicit human approval?
7. What benchmark sharing/anonymization policy, if any, is approved across tenants?

## Verification Status and Decision Gate

- **Existing verified implementation:** a maintenance-prediction endpoint exists; test evidence does not establish predictive validity. Frontend API tests cover session/cache behavior, not KPI truth. Static cost/analytics/telematics examples and false fallback metadata are audit findings.
- **Proposed architecture:** domain-owned KPI definitions, lineage/freshness/data-status metadata, truthful failure behavior, and traceable advisory AI.
- **Future implementation work:** current UI correction, KPI catalog/formulas, normalized financial data, model evaluation, and executive action loops.
- **Owner approval required:** KPI formulas/owners, data classification/freshness, AI processing/guardrails, and automation policy. No UI, API, KPI, or model implementation is authorized by this PROPOSED ADR.
