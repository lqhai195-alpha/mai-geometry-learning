---
status: accepted
date: 2026-08-26
owner: product-owner
supersedes: section-layout portions of 0004
---

# Canonical seven-section lesson contract and progress compatibility

## Context

The feedback documents define seven visible lesson parts, but the existing URL
contract still exposes separate `examples`/`practice` concepts and names the
private student workspace as a public showcase. At the same time, persisted
lesson progress is based on eight ordered learning steps. Renaming visible
sections must not erase or fabricate a learner's completion state.

Sections that explain how to build a model also have a different purpose from
the place where a learner submits private evidence. A guide must remain usable
without a camera or materials, while a submission must be explicitly tied to
the real-product activity and its privacy rules.

## Decision

1. Every shape lesson exposes these canonical section ids in this order:
   `explore`, `formula-discovery`, `formula-memory`, `examples-practice`,
   `basic-build`, `real-product`, `student-products`.
2. Section 4 contains two accessible child tabs, `examples` and `practice`.
   They remain separate learning steps internally, but are one visible section.
3. Sections 5 and 6 are read-only construction guides. They never create a
   practical submission and never change knowledge progress.
4. Section 7 is the learner's private product workspace. It is the only lesson
   section that may submit media, and it submits against the `creative_build`
   activity associated with section 6.
5. Keep the eight ordered progress step ids unchanged. Increment the lesson
   revision from 3 to 4 and adapt revision-3 rows only when their completed ids
   are still a valid ordered prefix of the current eight-step contract.
6. Preserve old bookmarks with explicit aliases:
   `examples`, `practice`, and `exercises` resolve to `examples-practice`;
   `workshop` resolves to `basic-build`; `creative-build` resolves to
   `real-product`; and `student-showcase` resolves to `student-products`.
7. Old aliases are input-only compatibility values. Newly generated URLs and
   UI state always use canonical ids.
8. If a stored or submitted revision cannot be safely adapted, the API returns
   a revision conflict instead of guessing progress.

## Consequences

- Links saved before this change continue to open the intended content.
- Existing valid learner progress survives the UI contract change without
  marking practical work complete or moving a learner forward.
- Examples and practice have a single, predictable place in navigation while
  retaining their existing completion semantics.
- Instructions and submission controls cannot be confused: the guide is safe
  to browse, and private media appears only in the learner workspace.
- The server must reject submission attempts for `basic_build`, even if a
  client bypasses the UI.

## Rejected alternatives

### Reset all progress when the visible sections change

Rejected because the underlying ordered learning steps did not change and a
reset would discard valid student work.

### Keep a public student showcase

Rejected because submitted media belongs to minors and ADR 0004 already
requires private access scoped to the learner, supervising teacher and admins.

### Put upload controls inside the real-product guide

Rejected because it merges instruction and evidence submission, recreates the
feedback issue, and makes the guide appear mandatory for lesson completion.
