# Cube vertical slice

**Status:** implementation baseline
**Approved:** 2026-08-13

## Student flow

1. `/dashboard` is the Today/Resume entry.
2. `/learn/cube` renders the new Lesson Player.
3. Other lesson routes keep the current workspace during migration.
4. Every lesson step has one primary learning action.
5. The practice step opens the server-owned assessment session flow.

## Boundaries

```text
CubeLessonPlayer
├── lesson step reducer
├── progress client
├── GeometryViewerAdapter contract
│   ├── R3FGeometryViewer
│   └── AccessibleGeometrySummary
└── assessment bridge (existing secure session flow)
```

- The player does not import Three.js types.
- The viewer does not fetch progress or assessment data.
- Ambient Canvas is decorative, optional and isolated.
- Preview mode is read-only and demonstrates progress locally; production saves sequential steps through `/api/student/progress`.

## Acceptance criteria

- Resume supports `?step=cube:<kind>` and optional `?assignment=<uuid>`.
- Preview may open a requested step directly; production waits for server progress before honoring a deep link.
- A learner can rotate/select in WebGL and inspect the same vertices, edges and faces in DOM.
- Controls are keyboard reachable, have Vietnamese names and are at least 44px on touch screens.
- `prefers-reduced-motion` disables ambient animation, auto rotation and step transitions.
- WebGL errors show the DOM alternative and a retry action.
- The 320px layout has no horizontal overflow; viewer stays above the task sheet.
- Only one lesson step can be newly completed per progress request.
- Legacy `/cube` remains available as rollback during the vertical slice.
- Typecheck, unit tests, production build and Cloudflare build pass.

## Verification evidence

- Unit/type gates: 205 tests across 38 files; TypeScript clean.
- Browser flow: all seven steps, required prediction, experiment slider and practice opening pass.
- Viewer flow: 2D, 3D, unfold, reset and DOM selection synchronization pass.
- Responsive: no page-level horizontal overflow at 320, 375, 768 or 1440 px.
- Resilience: forced `webglcontextlost` shows the DOM fallback; retry remounts the canvas.
- Preview practice: public questions render without answers and never persist a result.

## Handoff to the next lesson

The cube slice is the accepted interaction baseline. The next lesson is
`rectangular_prism` because it reuses the cuboid renderer, selection model,
layer controls, formula narration contract and assessment session flow without
introducing a new geometric family. Its content, examples and questions must
still be reviewed separately; sharing a renderer does not mean sharing
pedagogy or answer keys.
