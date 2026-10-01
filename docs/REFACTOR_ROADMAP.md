# Refactor roadmap

## Objective

Move the product toward the modular-monolith contract in `docs/ARCHITECTURE.md`
without changing public routes, database semantics, curriculum content, or
release gates.

## Baseline hotspots

- Backend routes still combine transport parsing, authorization, database reads,
  and domain orchestration.
- `LearningAdminDashboard`, `GeoAIStudio`, `PracticePanel`, `GeometryMesh`, and
  `FormulaDiscovery` combine data loading, state machines, and rendering.
- `src/lib/learningAuth.ts` remains a cross-cutting compatibility boundary for
  session parsing, validation, password hashing, and identity projection.
- Legacy GeoGebra/studio routes remain isolated but still share viewer and
  assessment primitives with the student journey.

## Refactor slices

| Slice | Backend | Frontend | Gate |
|---|---|---|---|
| 1 | Dashboard application service | Dashboard data loader | Typecheck + unit/integration tests |
| 2 | Identity application use cases | Auth form state and session client | Auth critical-flow integration |
| 3 | Assessment session/submission use cases | Practice/exam state machine | Assessment and exam integration |
| 4 | Management use cases and repositories | Management feature workspaces | Management V2 integration |
| 5 | Practical project use cases | Upload/review state components | Private media integration |
| 6 | AI/GeoGebra provider ports | Viewer and tutor feature boundaries | Provider fallback + visual smoke |
| 7 | Remove compatibility adapters after migration evidence | Retire legacy UI entry points | Production release checklist |

## Progress in this working tree

- Slice 1: dashboard role dispatch moved to a classroom application service;
  dashboard fetch and curriculum ordering moved to a frontend data boundary.
- Slice 2: session model, password hashing, and learning-user queries moved to
  identity modules; login uses an application use case. Auth forms use a shared
  client API boundary. `src/lib/learningAuth.ts` remains a compatibility adapter
  for existing route imports.
- Slice 3: starting a practice assessment now runs through an application use
  case; the practice catalog and abandon action use a frontend API boundary.
- Slice 5, frontend boundary only: practical activity loading, submission
  preparation, upload, finalization, and comments use a shared client API module.
- Slice 4, management core: overview and student-detail queries, teacher/student
  create and edit actions, classroom listing and creation, and managed password
  reset now have application entry points. The admin shell uses a management
  client API boundary and separate overview, account editor, and lifecycle
  dialog components. Student/classroom/exam/practice feature workspaces remain
  separate components.
- Five-step stabilization pass: archived question rows no longer fall back to
  catalog questions when a database has managed rows; the canonical
  `basic-build` section is handled by the geometry/player paths; practical
  request logs avoid serializing errors; GeoGebra now exposes a timeout/error
  fallback; the private student-products copy no longer describes a public
  showcase. Added publication-boundary coverage and reran assessment,
  invitation, media-outbox, notification, curriculum, progress and security
  tests.

Further management lifecycle routes, practical backend, AI/GeoGebra, and
assessment submission flows still need their planned slices. Some feature
components remain large and need further state/presentation separation.

## Rules

- Keep `src/app` as transport adapters: parse, authenticate, call an
  application service, serialize.
- Keep domain modules free of React, Next.js, Drizzle, and provider SDKs.
- Introduce one application boundary per vertical slice before moving code.
- Preserve route contracts and error codes during the migration.
- Run the existing release gates after every slice; do not mix content changes
  into a structural refactor.
