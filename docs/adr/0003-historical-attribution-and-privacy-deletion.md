---
status: accepted-phase-0-implemented
date: 2026-08-16
owner: product-owner
---

# Historical attribution and privacy deletion

## Context

Classroom, student and teacher ownership can change over time. Deriving old reports from current ownership rewrites history. At the same time, permanent deletion of a minor's account must not leave person-level learning records that can still be linked back to the child.

## Decision

1. Capture teacher, classroom and academic-year attribution when an assessment session or learning activity event is created.
2. Copy assessment attribution from the session to the submission; never recalculate it at submit or report time.
3. Track classroom owner periods separately from the classroom's current teacher.
4. Keep current progress state for resume, while immutable activity events provide historical attribution.
5. Archive retains person-level data for a 30-day recovery window.
6. Permanent deletion removes the learning user, profile, membership, progress, activity, assessment session, submission details and all direct person-level learning rows.
7. Do not retain a stable anonymous learner identifier or a submission row that can be linked back to the deleted child.
8. Closed classroom/year reports use aggregate snapshots without student rows. Current/open reports may change after permanent deletion and must expose data coverage.
9. Teacher accounts and used classrooms are archived rather than permanently deleted in the MVP.
10. Audit metadata is sanitized during purge and does not retain the child's username, name, phone, email, answers or weak-topic details.

## Consequences

- Historical attribution remains correct after ordinary transfers, archives and restores.
- Permanent privacy deletion is an explicit exception to person-level historical preservation.
- Closed-period headline reports can remain stable without retaining deleted learner records.
- Open-period totals and averages can change after deletion.
- Additional event and snapshot tables are required, but reporting logic becomes explicit and testable.

## Rejected alternatives

### Derive history from current membership

Rejected because transfers would reassign old learning activity to the new class or teacher.

### Keep pseudonymous per-student submissions after deletion

Rejected because classroom, timestamps and repeated attempts can still make a child re-identifiable, especially in a small class.

### Hard delete without aggregate snapshots

Rejected because closed class reports would change without any explanation after a privacy purge.

### Restore ended membership rows

Rejected because reopening a row erases the historical gap. Restore or rejoin creates a new membership period.

## Implementation reference

The detailed contract is docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md. Migration and test gates are in docs/MANAGEMENT_MIGRATION_ACCEPTANCE_PLAN.md.
