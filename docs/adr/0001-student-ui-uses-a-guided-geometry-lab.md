---
status: accepted
date: 2026-08-13
owner: product-owner
---

# Student UI uses a guided geometry lab

The new frontend serves one student journey: `Today/Resume -> Lesson Player -> Assessment -> Remediation`. Canvas 2D may create an ambient geometric background but never owns required content or pointer interaction. Lesson steps use a renderer-neutral `GeometryViewerAdapter`; Three.js/React Three Fiber remains the first 3D renderer while SVG/DOM representations provide appropriate 2D and accessible alternatives. Server APIs own progress, assessment sessions and grading; UI reducers own only transient interaction. AI and TTS are optional enhancements and cannot block lesson completion. Mobile places the viewer above a contextual task sheet instead of shrinking the legacy three-panel studio. The visual direction is a modern geometry workshop with one cobalt accent, restrained motion and explicit reduced-motion/degraded states.

The first implementation is a reversible vertical slice for `cube`. Other lessons retain the stable legacy workspace until the slice passes accessibility, mobile, browser, performance and product-owner review gates.
