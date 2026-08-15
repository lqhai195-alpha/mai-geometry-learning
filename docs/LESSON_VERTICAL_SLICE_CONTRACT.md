# Lesson vertical-slice contract

This document records the reusable boundary extracted from the accepted cube
lesson. It is an implementation contract for the next shapes and is not a
replacement for teacher review of lesson content.

## Six-part student journey

```text
explore -> formula-discovery -> formula-memory -> examples -> practice
                                                           \-> workshop (optional)
```

Each lesson player owns only transient interaction state. Progress and
assessment results are owned by server APIs. Admin preview can open every
section and grade a local practice attempt, but never persists progress or a
result.

## Lesson contract

`CoreLesson` supplies:

- topology, named vertices/edges/faces and a renderer-neutral `GeometryModel`;
- formulas with plain text, LaTeX and a short learner-facing explanation;
- guided examples with prompt, hints, solution steps and takeaway;
- a virtual experiment when the formula benefits from manipulation;
- stable lesson step IDs for resume and progress validation.

## Viewer contract

The viewer is behind `GeometryViewerAdapter`. A lesson may render Three.js/R3F
today and an SVG/DOM fallback later without changing progress or assessment
code. Required interactions are:

- rotate/zoom/reset and reduced-motion fallback;
- select and hover vertices, edges and faces;
- toggle visibility layers;
- synchronize selection with an accessible DOM list;
- expose unfold/2D views only when the shape supports them.

Narration is an enhancement. Audio assets must be versioned by lesson and
voice; a missing asset must leave the text explanation usable.

## Assessment contract

The server selects a ten-question snapshot from the shape-specific bank. The
client receives public questions only, submits answers by session ID, then
renders score, per-question explanation and remediation. Question generation
must be stable for one attempt and random only when a new session starts.
Preview and admin-local grading must select from the same curated assessment
registry as the server session API; they may skip persistence, but must not
substitute a smaller generated fallback bank.

## Reuse rule

Share contracts, state reducers and renderer primitives. Do not share
shape-specific formula wording, examples, narration scripts or answer keys
without a pedagogical reason and an explicit test.

## Current rollout

The accepted cube slice is followed by `rectangular_prism`,
`triangular_prism`, `quadrilateral_prism` and `triangular_pyramid`. These
polyhedron lessons share a data-driven presentation profile,
geometry/formula narration registries and one player, while keeping their own
examples, formulas, question banks and versioned Vbee voice packs. Only cuboids
expose cuboid-specific unfolding controls.

Adding a polyhedron lesson now requires a presentation profile, geometry
narration, formula narration, guided examples and a question bank. Route and
player code must not add another shape-specific branch.

## Pyramid extension

Structural topology and educational helpers are different contracts. The
triangular pyramid exposes four structural vertices, six structural edges and
four faces. O/H are special points; SO/SH are auxiliary edges. They remain
selectable, hoverable, narratable and layer-controlled without changing the
topology shown to the learner.

The formula-discovery profile distinguishes `p`, `d = SH` and `h = SO`. Its
volume experiment uses discrete pours from one to three so the learner sees
that three pyramids fill one prism with the same base and height. This profile
is the reusable base for the square pyramid; its shape-specific names, examples
and assessment content must still be authored and tested separately.

## Project-wide audio standard

All lessons use the centralized `VBEE_AUDIO_CONFIG`: Vbee voice
`hn_female_ngochuyen_full_48k-fhg`, speed `0.96`, MP3 at 128 kbps. The
credentials remain server-side/local-only and are never committed. Each lesson
stores versioned assets under `public/audio/<lesson-key>/v<revision>` with a
manifest recording the voice and generation settings. Generation scripts reject
per-lesson voice or speed overrides and resume safely after temporary API errors.
