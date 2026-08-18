---
status: accepted-implemented
date: 2026-08-16
owner: product-owner
---

# Role-based management workspace and first-class classrooms

## Context

The current management experience renders one large LearningAdminDashboard inside StudentShell. The data model already contains teachers, supervised students, classrooms, memberships, assignments, progress and submissions, but classrooms are treated mainly as supporting groups. Current transfer and archive flows can delete memberships, and reports infer ownership from the student's current teacher. Those choices are insufficient once teachers create named classes such as 8A and 8B, compare class outcomes, or hand a class to another teacher.

## Decision

1. Introduce a dedicated ManagementShell with role-specific navigation and route-level authorization for admin and teacher workflows. Staff may still preview lessons, but preview activity does not create student progress or submissions.
2. Treat Classroom as a first-class aggregate with grade, academic year, owner, lifecycle, memberships, assignments and results.
3. Keep teacher registration ownership and class membership separate. A four-digit teacher code resolves the supervising teacher and returns only that teacher's active classes open for enrollment. When at least one class is available, class selection is required and membership is created with the account. When none is available, registration still succeeds and the student enters an Unassigned pool. The legacy class join code is not part of the MVP UI/API.
4. Model academic year explicitly and allow one active primary classroom per student per academic year in the MVP. Membership carries the academic-year key so SQLite/Turso can enforce a partial unique index. Additional clubs or support groups require a later explicit model extension.
5. Preserve membership history using active/ended periods instead of deleting or reopening old memberships during transfers, archives or restores.
6. Snapshot teacher, classroom and academic-year attribution when an assessment session starts, then copy it to accepted submissions. Historical reports use event-time attribution, not current ownership.
7. Calculate management metrics on the server using documented definitions. Class averages first calculate each student's latest relevant result, then average students with equal weight.
8. Model activity analytics with the minimum events required for operations. A new visit starts after 30 minutes of inactivity; raw click, pointer and scroll tracking is excluded.
9. Present class quality as separate participation, progress, result distribution and support indicators. Do not collapse them into a single opaque score.
10. When archiving or replacing a teacher, admin can transfer whole classes as well as individual students, with transactional updates and audit records.
11. Record classroom ownership periods separately from the current owner.
12. Separate immutable assignment creator from the classroom owner who currently manages the assignment.
13. Use exact RBAC semantics: out-of-scope resources return 404, disallowed role actions return 403, and teachers see resource history rather than global audit.

## Consequences

- Existing identity, assessment and learning modules remain reusable; this is an extension of the modular monolith, not a full backend rewrite.
- Database migrations and backfills must precede management dashboard implementation.
- `/management` now uses `ManagementShell`; the remaining transition is splitting the large dashboard component into bounded management features.
- Queries need server-side filtering, pagination and aggregation rather than loading the entire management dataset into the browser.
- More explicit empty, loading, permission and lifecycle states are required, but the UI becomes easier to reason about and scale.
- Historical reports remain stable after transfers, renames and archives.
- Domain, data and API implementation follows docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md.
- Migration, rollback and acceptance gates follow docs/MANAGEMENT_MIGRATION_ACCEPTANCE_PLAN.md.

## Rejected alternatives

### One mega dashboard for all roles

Rejected because it mixes unrelated workflows, creates role-condition complexity and does not scale on small screens or large datasets.

### Derive historical ownership from current student profile

Rejected because transferring a student or teacher would rewrite the meaning of past submissions and class reports.

### Delete memberships on transfer or archive

Rejected because it removes the evidence needed for historical reporting and audit.

### Track every page view, click and pointer movement

Rejected because it collects unnecessary data about minors and still does not provide a reliable measure of learning.

### One class-quality score

Rejected because a single number hides participation, progress and outcome differences and can lead to misleading comparisons.

## Implementation reference

The product and UX specification is docs/MANAGEMENT_WORKSPACE_ARCHITECTURE.md. The implementation contract is docs/MANAGEMENT_DOMAIN_DATA_API_CONTRACT.md and the migration runbook is docs/MANAGEMENT_MIGRATION_ACCEPTANCE_PLAN.md.
