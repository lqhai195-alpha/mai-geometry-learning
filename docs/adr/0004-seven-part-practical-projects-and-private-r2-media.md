---
status: accepted
date: 2026-08-17
owner: product-owner
---

# Seven-part practical projects and private R2 media

## Context

The lesson player currently presents a six-section journey and treats workshop
content as optional. The product owner wants two distinct hands-on stages:
students first build a guided cardboard model, then create a more open-ended
object and submit images or a short video for teacher feedback.

These submissions contain media from minors and have a different lifecycle from
scored assessment submissions. They need a simple submit/review/redo flow,
private comments, bounded retention and object cleanup. Sending file bodies
through the application Worker would also add avoidable memory, latency and
platform pressure.

## Decision

1. Standardize every lesson on seven UI sections: explore, formula discovery,
   formula memory, examples, practice, basic build and creative build.
2. Sections 1-5 define knowledge completion. Sections 6-7 are reference
   instructions without per-step completion controls and never reduce theory
   completion.
3. A teacher may require a practical activity through the existing assignment
   aggregate. The requirement, deadline and review state are reported separately
   from lesson knowledge progress.
4. Introduce a `practical-project` module and dedicated activity, submission,
   attempt, asset, comment and moderation models. Do not reuse
   `student_submissions` or store per-step practical progress.
5. Keep submissions private to the student, the supervising teacher in the
   authorized scope and admins. Do not provide a public gallery or
   student-to-student comments in the MVP.
6. Store metadata and authorization state in Turso and image/video bytes in a
   private Cloudflare R2 bucket.
7. Upload directly from the browser with short-lived presigned PUT URLs. The
   application authorizes the intent and verifies/finalizes the object, but does
   not proxy file bodies.
8. Serve media only through short-lived authorized read URLs. Permanent privacy
   deletion includes retryable R2 object cleanup.
9. Do not expose a draft workflow. One student action uploads and submits the
   media after server verification. A submitted attempt counts as delivered;
   teachers only intervene by requesting a redo with a required comment.
10. Retain only the two most recent submitted attempts for each student,
    activity and context. A third successful attempt revokes access to the oldest
    one and schedules its images/video for retryable R2 deletion.
11. Limit each submission attempt to four images of at most 5 MB each and one
   MP4 H.264/AAC video of at most 60 seconds and 50 MB. Client image re-encoding
   removes EXIF; server verification remains authoritative.
12. Depend on a `MediaStorage` port so video can migrate to Cloudflare Stream
    without changing the practical-project domain.
13. Release the complete `rectangular_prism` vertical slice first. Expand to the
    other eight lessons only after product-owner and teacher acceptance.
14. AI-generated instructional images require provenance and teacher review and
    must never be represented as genuine student work.

## Consequences

- The student journey is clearer, while lesson completion is not held hostage by
  access to craft materials or a camera.
- Practical work gains a clear `submitted -> redo requested -> submitted` flow
  instead of being forced into assessment score tables or a mandatory approval
  queue.
- Direct R2 upload keeps application Workers out of the media data path and
  minimizes pilot cost.
- Private media requires signed URL generation, CORS configuration, quota,
  orphan cleanup, deletion jobs and stricter authorization tests.
- Teachers receive a recent-submissions list inside the existing
  classroom/student workspace rather than a mandatory review queue or another
  top-level management menu.
- Storage is bounded to two recent attempts. Older person-level media and
  comments are removed; only a minimal non-content moderation event remains.
- The UI and schema avoid user-managed drafts, but incomplete uploads still need
  short-lived technical state and scheduled cleanup.

## Rejected alternatives

### Keep one optional workshop section

Rejected because guided construction and creative application have different
learning goals, instructions and evidence.

### Include practical work in the theory completion percentage

Rejected because material/device access varies and would make a completed
knowledge journey appear incomplete.

### Reuse `student_submissions`

Rejected because assessment submissions model answers and scores, not media
attempts, comments and redo review.

### User-visible drafts and unlimited submission versions

Rejected because they add controls and history that the current teaching flow
does not need. Two recent attempts are enough for the teacher to compare the
redo while keeping R2 usage predictable.

### Proxy uploads through the Worker

Rejected because it adds an unnecessary media hop and increases runtime,
latency and failure risk.

### Public R2 URLs or a public gallery

Rejected because the media belongs to minors and public discovery is not needed
for the learning outcome.

### Use Cloudflare Stream from the first pilot

Rejected for the current small, short-video pilot. R2 is sufficient and cheaper;
the storage port preserves a later migration path when transcoding or adaptive
playback becomes necessary.

### Implement all nine lessons at once

Rejected because content safety, upload behavior and teacher review UX must be
validated end-to-end before multiplying content and media.

## Implementation reference

The detailed product, data, API, storage, privacy and rollout contract is
`docs/PRACTICAL_PROJECT_ARCHITECTURE.md`. The reusable lesson boundary is
`docs/LESSON_VERTICAL_SLICE_CONTRACT.md`.
