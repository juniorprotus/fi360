# ADR-004: Payment and Financial Services P0 Foundation

- **ID:** ADR-004
- **Status:** PROPOSED — requires explicit owner approval
- **Date:** 2026-11-09
- **Related tasks:** [FI360-PAY-001](../../../task.md#fi360-pay-001--designing-the-p0-payment--financial-services-foundation), [FI360-ARCH-001](../../../task.md#fi360-arch-001--approving-tenant-organization-and-master-data-ownership), [FI360-ARCH-002](../../../task.md#fi360-arch-002--establishing-durable-audit-and-event-contracts)
- **Governing sources:** [Architecture Mapping, Payment & Financial Services Layer addendum, Sections 1–10](../../FI360_ARCHITECTURE_MAPPING_UPDATED_PAYMENT_LAYER.docx); [Developer Manual, P2/P3/P5/P6/P8 and payment Definition of Done](<../../FI360 Developer Instructio1.docx>); [compliance audit](../../audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)

## Context and Problem Statement

No payment, billing, ledger, or provider integration model/API was found in the current backend. The governing addendum requires the normalized Payment & Financial Services foundation to be designed before the platform core is frozen, followed by P1 Kenya/M-Pesa, billing, and operational integration, P2 additional rails/advanced finance, and P3 ecosystem/embedded finance. The payment capability is cross-cutting and belongs to the Financial Services architecture layer, not a seventeenth business domain.

## Governing FI360 Requirements

- Finance & Commercial Intelligence measures what is owed, earned, spent, allocated, and measured.
- Billing determines charges/invoices; the Financial Ledger is the controlled record of postings/allocations.
- Payment & Financial Services initiates, moves, confirms, reverses, refunds, and reconciles money.
- Integration adapters alone know provider-specific protocols; business domains call normalized FI360 APIs.
- Every monetary transaction carries its own currency; KES is supported without blocking other currencies.
- Status history is immutable; reversals/refunds are new records; payment initiation is idempotent.
- P0: domain boundaries, normalized data model, provider/account/transaction models, currency, tenant isolation, audit, idempotency, secure secrets.
- P1: M-Pesa initiation/callback lifecycle, receipts/reconciliation; billing/subscriptions; operational financial integration.
- P2: Airtel/banks/cards/PSPs, disbursements/settlement, automated reconciliation, advanced multi-currency.
- P3: marketplace settlement/embedded finance, subject to licensing and partnerships.

## Architectural Options Considered

1. **M-Pesa-first business-domain code.** Short path to a launch rail but binds core objects and workflows to one provider/country.
2. **Provider-agnostic Financial Services layer with adapters.** Normalizes requests/status/account/provider capabilities; more design work but permits rail replacement/addition.
3. **Payments without a financial ledger.** Simpler initiation but cannot provide authoritative postings, allocations, controlled corrections, or reconciliation.
4. **Ledger postings embedded in operational modules.** Convenient for first workflows but violates money ownership and creates inconsistent accounting.
5. **One general-purpose “Finance” domain for billing, payments, and reporting.** Simple naming but contradicts the source's explicit distinct responsibilities and cross-cutting Financial Services layer.

## Recommended Decision (Proposed)

Adopt **Option 2**, with a controlled ledger and explicit separations, subject to owner/accounting/legal approval. P0 is a **design and foundation** priority; this ADR does not authorize implementation of a provider, M-Pesa, or another rail.

### Domain and layer ownership

- Keep all 16 business domains intact. Payment & Financial Services is the seventh-layer architecture's **Financial Services** capability; it is not Domain 17.
- Finance & Commercial Intelligence owns financial measurement, cost/revenue attribution, profitability, and finance KPIs.
- Billing owns charge calculation, billing profiles/cycles, invoices and invoice lines. The exact module placement may be a Financial Services sub-capability, but it does not own provider movement or ledger truth.
- The Financial Ledger owns immutable controlled postings, balanced-entry rules, and allocation references. Accounting basis/chart-of-accounts rules require explicit Finance approval before implementation.
- Payment orchestration owns normalized payment requests, provider/account routing, attempts, lifecycle, callback verification, refunds/reversals, receipts, and reconciliation workflow.
- Integration owns provider adapters and external protocol/credential handling. No business domain calls a provider directly.

### P0 normalized objects and minimum data

Model boundaries for the addendum's objects: `PaymentProvider`, `PaymentAccount`, `PaymentMethod`, `PaymentTransaction`, `PaymentAttempt`, `PaymentAllocation`, `PaymentStatusHistory`, `PaymentWebhookEvent`, `Refund`, `Reversal`, `BillingProfile`, `Subscription`, `BillingCycle`, `Invoice`, `InvoiceLine`, `Receipt`, `FinancialLedgerEntry`, `ReconciliationBatch`, `ReconciliationItem`, `Currency`, `ExchangeRate`, `PaymentFee`, and `PaymentLimit`. Exact schema ownership and optionality require Finance/Product approval.

Each payment transaction records internal ID; tenant and organization; provider/account/method IDs; type/purpose; amount/currency; exchange rate/context when converted; payer/payee reference; internal/provider references; idempotency key; status/failure code; lifecycle timestamps; source domain/entity type/ID; creator/approver; reconciliation status; and audit metadata. Never trust a client-supplied tenant/source ownership claim.

### Monetary representation and lifecycle

- Store the amount as a precise decimal or integer minor-unit representation paired with an ISO currency code; never use binary floating-point for money. The implementation must preserve currency-specific exponent/minor-unit rules and explicitly represent rounding.
- KES is a supported launch currency, not the global default. Each transaction is denominated in exactly one currency. Conversions store source/target currencies, rate, provider/source, effective time, and rounding context; conversion does not overwrite the original amount.
- Retain the addendum's status vocabulary: `INITIATED`, `PENDING`, `PROCESSING`, `SUCCESSFUL`, `FAILED`, `CANCELLED`, `EXPIRED`, `REVERSED`, `REFUNDED`, and `PARTIALLY_REFUNDED`. Every transition is appended to status history with actor/source and evidence.
- Idempotency is scoped to tenant, operation/purpose, and client key; persist a request fingerprint and original result. Reuse with a different payload is rejected. Provider callbacks also deduplicate by provider/account/reference and verified event identity.
- Refunds/reversals are controlled new records linked to the original transaction and new ledger entries; never erase or rewrite the successful original.
- A provider callback is untrusted until authenticated and verified. Persist the verified callback/evidence before applying its transition; handle duplicate, delayed, out-of-order, and invalid callbacks without false success.

### Security and access

- Use the proposed explicit permission family: `VIEW_PAYMENT`, `INITIATE_PAYMENT`, `APPROVE_PAYMENT`, `CANCEL_PAYMENT`, `REFUND_PAYMENT`, `VIEW_FINANCIAL_LEDGER`, `POST_FINANCIAL_ENTRY`, `RECONCILE_PAYMENT`, `MANAGE_PAYMENT_PROVIDERS`, `MANAGE_PAYMENT_ACCOUNTS`, `MANAGE_BILLING`, and `VIEW_PAYMENT_AUDIT`.
- Outbound payments separate initiation and approval (maker-checker); thresholds, beneficiary changes, and emergency controls require owner-defined policy.
- Store provider credentials only in an approved secret manager/KMS; data models contain secret references, not plaintext secrets. Rotation, least privilege, and access audit are mandatory.
- Every operation is tenant/org scoped, audited, and correlated to its source object and actor. External provider references are not authorization tokens.

## Rationale

This follows the payment addendum without collapsing billing, ledger, payment movement, integration, and finance analytics into one responsibility. Normalized core objects make a future M-Pesa adapter replaceable, while immutable status/ledger history and idempotency support recovery and reconciliation. The policy preserves P0 as a foundation and does not misclassify later P1/P2/P3 delivery as overdue.

## Consequences and Trade-offs

- Financial accounting rules, double-entry design, ledger chart, tax treatment, and reconciliation authority need specialist owner approval; this ADR intentionally does not invent them.
- Precise amounts, currency metadata, immutable events, and callback verification add schema and operational complexity.
- Provider outages produce explicit `PENDING`/`FAILED` states and controlled retries; user experience must not imply that a payment succeeded before verified evidence.
- Billing/invoice creation may be implemented before provider integration only if it does not claim settlement and respects approved P0 boundaries.
- Disbursement and settlement remain subject to provider capabilities, legal/regulatory clearance, and maker-checker controls.

## Security and Tenant-Isolation Implications

- Payment account, transaction, invoice, ledger, and reconciliation access all require verified tenant context, organization scope where applicable, resource-level permission, and audit.
- Payment credentials and callback secrets are restricted to adapters; logs and events redact account/credential/PII fields.
- Callback verification includes provider signature/authenticity, expected account, amount, currency, references, freshness/replay controls, and safe persistence.
- Idempotency and uniqueness constraints include tenant/provider/account context to avoid both cross-tenant collisions and replay.
- No payment operation can be initiated by an unauthenticated provider response alone; provider events are correlated to a previously valid internal request or handled as unmatched reconciliation evidence.

## Data-Model and API Implications

- Normalized Payment API contracts include create/request, retrieve/status, cancel where supported, refund/reversal, allocation, reconciliation, and provider/account administration.
- Payment initiation requires an idempotency key and source reference; response shapes distinguish accepted/pending from provider-confirmed success.
- Ledger entries are append-only and corrections are compensating entries. Allocation and reconciliation have their own states/history.
- Billing APIs calculate and issue invoices but do not call provider APIs or mutate balances.
- Amount/currency and conversion precision, KES support, status transition matrix, provider references, request fingerprint, unique constraints, retention, and callback payload redaction must be specified before schema implementation.
- Event contract examples from the governing docs include `PaymentRequested`, `PaymentInitiated`, `PaymentPending`, `PaymentSuccessful`, `PaymentFailed`, `PaymentCancelled`, `PaymentExpired`, `PaymentReversed`, `PaymentRefunded`, `InvoiceIssued`, `InvoicePaid`, `PaymentAllocated`, `PaymentUnmatched`, `PaymentReconciled`, and `SubscriptionPaymentFailed`.

## Cross-Domain Implications

Commercial/Customer and Freight produce invoices/source obligations; Workshop, Inventory, Tyre, Fuel, and Partner provide approved cost/bill sources; billing creates invoices; Payment & Financial Services moves funds through adapters; the ledger posts controlled financial facts; allocation maps transactions to invoices/source entities; reconciliation matches provider records; Finance/AI/Executive Intelligence consume normalized, tenant-scoped outputs. Operations do not manipulate balances. Payment events may trigger downstream work only through verified, idempotent contracts.

## Implementation Sequence

1. Obtain architecture, Finance, security, and legal approvals for boundaries, accounting/ledger authority, tenant model, currency, permissions, and launch-market compliance.
2. Complete P0 domain/API/data/security design and threat/reconciliation review; no provider-specific rail.
3. Implement and test P0 models, audit, idempotency, immutable status history, provider/account abstraction, secret references, and ledger posting invariants.
4. Only after P0 approval and readiness, execute P1 M-Pesa adapter, verified callback lifecycle, receipts/reconciliation, billing, and operational integration as separately tracked work.
5. P2 additional rails/disbursements/advanced reconciliation follow commercial/regulatory approval.
6. P3 ecosystem settlement/embedded finance follows formal partner architecture, partnerships, licensing, and risk controls.

## Dependencies and Blockers

- ADR-001 tenant/organization and migration decision.
- ADR-003 audit/event/outbox decision.
- Finance-approved ledger and accounting principles; currency/exchange-rate and rounding rules.
- Approved secret-management/KMS provider and launch-country regulatory/payment-provider arrangements.
- FI360-API-001 normalized contracts.
- P1, P2, and P3 are not started or made due by this ADR.

## Open Questions Requiring Owner Approval

1. Who is the legal/accounting owner of the ledger, and what accounting basis, chart, and balancing rules apply?
2. Which roles and approval limits govern initiation, disbursement, cancellation, refunds, ledger posting, and reconciliation?
3. Are internal amounts stored as integer minor units with currency-specific exponents, or a decimal type with explicit precision? Which rounding policy governs fees and FX?
4. Which provider accounts are owned by FI360 versus a Tenant/customer/partner, and who is merchant of record for each flow?
5. What callback evidence, unmatched-payment workflow, retention, settlement/fee treatment, and reconciliation authority are required?
6. What KES launch capabilities and legal approvals are required before P1 M-Pesa integration?
7. Which P1 billing capabilities are required by the SaaS plan versus operational invoices, and who owns invoice numbering/tax rules?

## Verification Status and Decision Gate

- **Existing verified implementation:** no backend payment/billing/ledger/provider subsystem was found or tested.
- **Proposed architecture:** provider-agnostic Financial Services layer, separate Billing/Ledger/Finance responsibilities, immutable transaction/status history, currency-aware amounts, tenant isolation, and P0-first sequence.
- **Future implementation work:** P0 design and implementation after approval; P1 M-Pesa/billing/financial integration only after P0; P2 and P3 remain later-stage.
- **Owner approval required:** accounting, provider/account ownership, currency precision, permissions, secrets, compliance, and P0 schema. This ADR does not implement M-Pesa or authorize payment operations.
