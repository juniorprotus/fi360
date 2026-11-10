# ADR-007: Canonical Task Tracker and Documentation Governance

- **ID:** ADR-007
- **Status:** PROPOSED — requires explicit owner approval
- **Date:** 2026-11-09
- **Related tasks:** [FI360-DOC-001](../../../task.md#fi360-doc-001--adopting-one-canonical-architecture-and-task-document-structure)
- **Governing sources:** [Developer Manual, Sections 1, 10, and 11](<../../FI360 Developer Instructio1.docx>); [AGENTS.md](../../../AGENTS.md); [task.md](../../../task.md); [tasks.md](../../../tasks.md); [compliance audit](../../audits/FI360_ARCHITECTURE_COMPLIANCE_AUDIT.md)

## Context and Problem Statement

The repository has two competing root progress files. `AGENTS.md` points contributors to `tasks.md` and says to update it; the current detailed architecture roadmap is in `task.md` and the audit identified a tracker conflict. Both contain user-owned work, and neither may be deleted or overwritten without explicit authorization. A governing decision is needed before agent instructions or history are changed.

## Governing FI360 Requirements

- Developers consult the governing architecture mapping, use P1–P8 procedures and Definition of Done, and keep work items consistent with repository state.
- The manual backlog convention is EPIC → REQ → TASK and each task references relevant domain/procedure; architecture backlog preparation leaves iteration/assignee blank.
- Current `AGENTS.md` explicitly names `tasks.md` and requires it be updated.
- Current `task.md` records unique FI360 task IDs, dependencies, acceptance criteria, verification, milestones, and twelve tracker-maintenance rules.
- Preserve existing user files; do not silently resolve governance conflicts.

## Architectural Options Considered

1. **Make `task.md` the canonical active roadmap; retain `tasks.md` as immutable historical progress.** Aligns with the detailed current task IDs and this audit, but conflicts with `AGENTS.md` until separately approved/updated.
2. **Keep `tasks.md` as the sole canonical tracker and merge the new roadmap into it.** Aligns with current agent guidance, but risks overwriting a modified user-owned historical file and disrupting the new task-ID/dependency structure.
3. **Maintain both as peer live trackers.** Avoids a migration decision but guarantees drift and ambiguous ownership.
4. **Move all state to an issue tracker and leave both files as history.** Could support workflow automation, but requires a tool/ownership decision and does not resolve immediate instructions.

## Recommended Decision (Proposed)

Adopt **Option 1** for future project status, subject to explicit owner approval:

- `task.md` becomes the canonical active architecture/implementation roadmap because it has the current task IDs, blockers, dependencies, acceptance criteria, milestone gates, and explicit distinction between implementation, testing, and production readiness.
- Preserve `tasks.md` unmodified as historical project-progress/reference material. Do not delete it, rename it, or copy its full contents into `task.md` as part of this ADR.
- Keep both files visible until a later authorized migration is completed. After approval, update `AGENTS.md` in a separate change to identify `task.md` as current, `tasks.md` as history, and link both. Do not modify `AGENTS.md` in this task.
- New task status and implementation evidence live only in `task.md` once the decision is approved. Historical work remains in `tasks.md`; new audit/ADR material is linked, not represented as completed implementation.
- Architecture governance remains hierarchical: Word documents are normative until replaced by an approved decision; ADRs record proposals/approved decisions; `architecture.md` and other derived guides are reconciled only after approval; task trackers record execution, not architecture authority.
- ADR status `PROPOSED` must remain distinct from `ACCEPTED` or implementation completion. Updating links to proposed ADRs does not approve their content.

## Rationale

The current `task.md` is already structured for traceable architecture implementation and explicitly records the tracker conflict. The existing `tasks.md` is a heavily modified historical progress log and should not be repurposed destructively. A single active tracker plus a preserved historical log minimizes drift, but instructions must be changed only after the owner approves the convention.

## Consequences and Trade-offs

- Until approval and authorized guidance update, contributors may still follow `AGENTS.md` and update `tasks.md`; this ADR cannot override current instructions.
- Maintaining both files temporarily is intentional but requires a visible conflict note and no duplicate status edits.
- Historical `tasks.md` may contain stale status/paths; it remains a record, not the current source of task truth.
- Any later consolidation needs an explicit backup/diff/review plan and must preserve original history and user edits.

## Security and Tenant-Isolation Implications

No runtime security boundary changes. Documentation must not imply that a proposed tenant or security architecture is implemented. Tracker links may expose task descriptions but contain no secrets; sensitive operational details must remain outside public issue text or logs.

## Data-Model and API Implications

No application schema or API changes. Documentation control is:

1. Governing FI360 Word documents.
2. Owner-approved ADRs for decisions and recorded changes.
3. Reconciled architecture/PRD/API/security guides as derived documentation.
4. `task.md` as proposed active execution tracker; `tasks.md` as preserved history after approval.
5. `AGENTS.md` as contributor instructions, updated only by explicit authorization after the canonical-tracker decision.

Links must be relative, stable, and validated. Proposed ADRs are not source-of-truth replacements for governing documents until accepted and reflected through a separately approved documentation reconciliation.

## Cross-Domain Implications

All domains and the seven architecture layers use the same task-status convention. Each task records domain/layer, relevant P1–P8 procedure, priority/stage, dependency, acceptance criteria, verification evidence, and decision/approval gate where applicable. P0–P3 payment priority labels and future-stage work remain explicitly distinguished; a task tracker cannot advance a provider rail or mark it due contrary to the governing sequence.

## Implementation Sequence

1. Owner reviews and approves or rejects the proposed canonical tracker.
2. If approved, make a separately authorized, surgical update to `AGENTS.md` and any other contributor guidance; do not alter historical `tasks.md`.
3. Establish link/status rules for `task.md`, ADRs, governing Word docs, and derived Markdown.
4. Reconcile pre-existing `tasks.md` history only through an approved, reviewable migration; never bulk-overwrite or delete.
5. Add documentation-link validation to an existing documentation check only if separately approved and consistent with project tooling.

## Dependencies and Blockers

- Owner decision on canonical tracker.
- Explicit authorization required to modify `AGENTS.md`, rename/migrate trackers, or rewrite `tasks.md`.
- FI360-DOC-001 tracks the governance work.

## Open Questions Requiring Owner Approval

1. Approve `task.md` as canonical and `tasks.md` as historical, or designate `tasks.md` canonical instead?
2. If `task.md` is approved, should `tasks.md` remain a read-only history file or be migrated into another archive?
3. Is a future `docs/architecture/decisions/README.md` index desired, or should the task tracker be the ADR index?
4. Which derived docs are authoritative after an ADR is accepted, and who approves their synchronization?
5. Should any future archival change preserve all embedded file links or convert them to repository-relative links?

## Verification Status and Decision Gate

- **Existing verified implementation:** `AGENTS.md` points to `tasks.md`; both root files exist; `tasks.md` is already user-modified; `task.md` contains the current audit roadmap and twelve maintenance rules.
- **Proposed architecture:** one active canonical roadmap (`task.md`) plus preserved historical `tasks.md`, with explicit authority hierarchy and no deletion.
- **Future implementation work:** update contributor instructions only after approval; any history migration is a separately approved change.
- **Owner approval required:** canonical tracker, historical-file treatment, ADR indexing, and authority synchronization. No tracker history or `AGENTS.md` change is authorized by this PROPOSED ADR.
