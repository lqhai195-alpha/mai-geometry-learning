import { and, asc, desc, eq, gt, inArray, isNull, ne, or, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  learningUsers,
  objectStorageDeletionOutbox,
  practicalActivityVersions,
  practicalComments,
  practicalModerationEvents,
  practicalSubmissionAssets,
  practicalSubmissionAttempts,
  practicalSubmissions,
  studentProfiles,
} from '@/db/schema'
import type { LearningSession } from '@/modules/identity/domain/session'
import { canManageStudent } from '@/modules/identity/domain/managementAuthorization'
import { currentClassmateIds, currentStudentClassroomId } from '@/modules/classroom/infrastructure/studentClassAccess'
import { getPracticalActivitiesForLesson, getPracticalActivity, type PracticalActivity } from '../domain/activityRegistry'
import {
  normalizePracticalComment,
  normalizeRedoReason,
  type PracticalAssetInput,
  type PracticalSubmissionStatus,
} from '../domain/practicalProject'
import { createObjectDeletionOutboxRows } from './objectDeletionOutbox'

export function practicalContextKey(assignmentId?: string | null): string {
  return assignmentId ? `assignment:${assignmentId}` : 'self'
}

export async function ensurePracticalActivityVersion(activity: PracticalActivity) {
  await db.insert(practicalActivityVersions).values({
    id: activity.versionId,
    lessonKey: activity.lessonKey,
    activityKey: activity.activityKey,
    version: activity.version,
    title: activity.title,
    activityKind: activity.kind,
    contentSnapshot: JSON.stringify({
      summary: activity.summary,
      outcome: activity.outcome,
      estimatedMinutes: activity.estimatedMinutes,
      materials: activity.materials,
      safetyNotes: activity.safetyNotes,
      steps: activity.steps,
      submissionPrompt: activity.submissionPrompt,
    }),
    rubricSnapshot: JSON.stringify({ criteria: activity.checklist }),
    provenanceSnapshot: JSON.stringify({ source: 'curriculum-team', assetMode: 'ai-guided-realistic' }),
    status: 'published',
    publishedAt: 1786896000,
  }).onConflictDoNothing()
}

export async function getStudentPracticalLesson(input: { actor: LearningSession; lessonKey: string; assignmentId?: string | null }) {
  const activities = getPracticalActivitiesForLesson(input.lessonKey)
  if (activities.length === 0) return []
  const versionIds = activities.map((activity) => activity.versionId)
  const contextKey = practicalContextKey(input.assignmentId)
  const viewerClassroomId = input.actor.role === 'student' ? await currentStudentClassroomId(input.actor.id) : null
  const classmateIds = viewerClassroomId ? await currentClassmateIds(viewerClassroomId) : []
  const submissionRows = input.actor.role === 'student' ? await db.select().from(practicalSubmissions).where(and(
      eq(practicalSubmissions.studentId, input.actor.id),
      eq(practicalSubmissions.contextKey, contextKey),
      inArray(practicalSubmissions.activityVersionId, versionIds),
      ne(practicalSubmissions.status, 'deleted'),
    )) : []
  const feedRows = await db.select({
    submission: practicalSubmissions,
    authorName: learningUsers.name,
    currentTeacherId: studentProfiles.teacherId,
  }).from(practicalSubmissions)
    .innerJoin(learningUsers, eq(practicalSubmissions.studentId, learningUsers.id))
    .innerJoin(studentProfiles, eq(practicalSubmissions.studentId, studentProfiles.userId))
    .where(and(
      inArray(practicalSubmissions.activityVersionId, versionIds),
      or(
        inArray(practicalSubmissions.status, ['submitted', 'redo_requested']),
        and(eq(practicalSubmissions.status, 'uploading'), gt(practicalSubmissions.latestAttemptNumber, 1)),
      ),
      input.actor.role === 'student' ? or(
        eq(practicalSubmissions.studentId, input.actor.id),
        viewerClassroomId && classmateIds.length ? and(
          eq(practicalSubmissions.classroomIdAtSubmission, viewerClassroomId),
          inArray(practicalSubmissions.studentId, classmateIds),
        ) : undefined,
      ) : undefined,
    ))
  return activities.map((activity) => {
    const submissions = submissionRows
      .filter((row) => row.activityVersionId === activity.versionId)
      .sort((left, right) => left.createdAt - right.createdAt)
      .map((submission) => ({
        id: submission.id,
        status: submission.status,
        latestAttemptId: submission.latestAttemptId,
        latestAttemptNumber: submission.latestAttemptNumber,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt,
      }))
    const submission = submissions.at(-1)
    const feedPosts = feedRows
      .filter(({ submission: row, currentTeacherId }) => row.activityVersionId === activity.versionId
        && (activity.kind === 'creative_build' || row.contextKey === contextKey)
        && (input.actor.role !== 'teacher' || currentTeacherId === input.actor.id))
      .sort((left, right) => left.submission.createdAt - right.submission.createdAt || left.submission.id.localeCompare(right.submission.id))
      .map(({ submission: row, authorName }) => ({
        id: row.id,
        status: row.status as 'uploading' | 'submitted' | 'redo_requested',
        latestAttemptId: row.latestAttemptId,
        latestAttemptNumber: row.latestAttemptNumber,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        authorId: row.studentId,
        authorName,
        canEdit: input.actor.role === 'student' && row.studentId === input.actor.id,
      }))
    return {
      ...activity,
      submission: submission ?? null,
      submissions: feedPosts,
    }
  })
}

export type PreparedPracticalAsset = PracticalAssetInput & {
  id: string
  kind: 'image' | 'video'
  objectKey: string
}

export async function findPracticalSubmissionForStudent(input: {
  studentId: string
  activityVersionId: string
  assignmentId?: string | null
}) {
  const [submission] = await db.select().from(practicalSubmissions).where(and(
    eq(practicalSubmissions.studentId, input.studentId),
    eq(practicalSubmissions.activityVersionId, input.activityVersionId),
    eq(practicalSubmissions.contextKey, practicalContextKey(input.assignmentId)),
    ne(practicalSubmissions.status, 'deleted'),
  )).orderBy(desc(practicalSubmissions.createdAt)).limit(1)
  return submission ?? null
}

export async function findUploadingPracticalSubmissionForStudent(input: {
  studentId: string
  activityVersionId: string
  assignmentId?: string | null
}) {
  const [submission] = await db.select().from(practicalSubmissions).where(and(
    eq(practicalSubmissions.studentId, input.studentId),
    eq(practicalSubmissions.activityVersionId, input.activityVersionId),
    eq(practicalSubmissions.contextKey, practicalContextKey(input.assignmentId)),
    eq(practicalSubmissions.status, 'uploading'),
  )).orderBy(desc(practicalSubmissions.createdAt)).limit(1)
  return submission ?? null
}

export async function findPracticalSubmissionByIdForStudent(submissionId: string, studentId: string) {
  const [submission] = await db.select().from(practicalSubmissions).where(and(
    eq(practicalSubmissions.id, submissionId),
    eq(practicalSubmissions.studentId, studentId),
    ne(practicalSubmissions.status, 'deleted'),
  )).limit(1)
  return submission ?? null
}

export async function getUploadingPracticalAttemptForRetry(submissionId: string, studentId: string) {
  const [row] = await db.select({
    submission: practicalSubmissions,
    attempt: practicalSubmissionAttempts,
  }).from(practicalSubmissions)
    .innerJoin(practicalSubmissionAttempts, eq(practicalSubmissions.latestAttemptId, practicalSubmissionAttempts.id))
    .where(and(
      eq(practicalSubmissions.id, submissionId),
      eq(practicalSubmissions.studentId, studentId),
      eq(practicalSubmissions.status, 'uploading'),
      eq(practicalSubmissionAttempts.status, 'uploading'),
    )).limit(1)
  if (!row) return null
  const assets = await db.select().from(practicalSubmissionAssets)
    .where(eq(practicalSubmissionAssets.attemptId, row.attempt.id))
    .orderBy(asc(practicalSubmissionAssets.createdAt))
  return { ...row, assets }
}

export async function createPracticalAttemptRecords(input: {
  studentId: string
  activityVersionId: string
  assignmentId?: string | null
  checklist: Record<string, boolean>
  studentNote?: string | null
  assets: PreparedPracticalAsset[]
  attribution: { teacherId: string | null; classroomId: string | null; academicYearId: string | null; source: string }
  existingSubmissionId?: string | null
  expectedStatus: PracticalSubmissionStatus | null
}) {
  const now = Math.floor(Date.now() / 1000)
  const submissionId = input.existingSubmissionId ?? crypto.randomUUID()
  const attemptId = crypto.randomUUID()
  let attemptNumber = 1
  let submissionCreatedAt = now
  await db.transaction(async (tx) => {
    if (input.existingSubmissionId) {
      const [existing] = await tx.select({ latestAttemptNumber: practicalSubmissions.latestAttemptNumber })
        .from(practicalSubmissions)
        .where(and(
          eq(practicalSubmissions.id, input.existingSubmissionId),
          eq(practicalSubmissions.studentId, input.studentId),
          eq(practicalSubmissions.status, input.expectedStatus ?? 'redo_requested'),
        )).limit(1)
      if (!existing) throw new Error('PRACTICAL_SUBMISSION_CHANGED')
      attemptNumber = existing.latestAttemptNumber + 1
      const updated = await tx.update(practicalSubmissions).set({
        status: 'uploading',
        latestAttemptId: attemptId,
        latestAttemptNumber: attemptNumber,
        updatedAt: now,
      }).where(and(
        eq(practicalSubmissions.id, input.existingSubmissionId),
        eq(practicalSubmissions.status, input.expectedStatus ?? 'redo_requested'),
      )).returning({ id: practicalSubmissions.id })
      if (updated.length !== 1) throw new Error('PRACTICAL_SUBMISSION_CHANGED')
    } else {
      const [latestPost] = await tx.select({ createdAt: practicalSubmissions.createdAt })
        .from(practicalSubmissions)
        .where(and(
          eq(practicalSubmissions.activityVersionId, input.activityVersionId),
          eq(practicalSubmissions.contextKey, practicalContextKey(input.assignmentId)),
          ne(practicalSubmissions.status, 'deleted'),
        ))
        .orderBy(desc(practicalSubmissions.createdAt))
        .limit(1)
      // Unix timestamps have one-second precision; keep a strict feed order
      // when several students post during the same second.
      submissionCreatedAt = Math.max(now, (latestPost?.createdAt ?? now - 1) + 1)
      await tx.insert(practicalSubmissions).values({
        id: submissionId,
        studentId: input.studentId,
        activityVersionId: input.activityVersionId,
        contextKey: practicalContextKey(input.assignmentId),
        assignmentId: input.assignmentId ?? null,
        teacherIdAtSubmission: input.attribution.teacherId,
        classroomIdAtSubmission: input.attribution.classroomId,
        academicYearIdAtSubmission: input.attribution.academicYearId,
        attributionSource: input.attribution.source,
        status: 'uploading',
        latestAttemptId: attemptId,
        latestAttemptNumber: attemptNumber,
        createdAt: submissionCreatedAt,
        updatedAt: now,
      })
    }
    await tx.insert(practicalSubmissionAttempts).values({
      id: attemptId,
      submissionId,
      attemptNumber,
      activityVersionId: input.activityVersionId,
      checklistSnapshot: JSON.stringify(input.checklist),
      studentNote: input.studentNote?.trim() || null,
      status: 'uploading',
      createdAt: now,
      updatedAt: now,
    })
    await tx.insert(practicalSubmissionAssets).values(input.assets.map((asset) => ({
      id: asset.id,
      attemptId,
      assetKind: asset.kind,
      objectKey: asset.objectKey.replace('{attemptId}', attemptId),
      originalFileName: asset.name,
      mimeType: asset.mimeType,
      byteSize: asset.byteSize,
      durationSeconds: asset.durationSeconds ?? null,
      uploadStatus: 'pending',
      deletionStatus: 'retained',
      createdAt: now,
      updatedAt: now,
    })))
  })
  return { submissionId, attemptId, attemptNumber }
}

export async function getAttemptForFinalize(attemptId: string, studentId: string) {
  const rows = await db.select({
    attempt: practicalSubmissionAttempts,
    submission: practicalSubmissions,
  }).from(practicalSubmissionAttempts)
    .innerJoin(practicalSubmissions, eq(practicalSubmissionAttempts.submissionId, practicalSubmissions.id))
    .where(and(
      eq(practicalSubmissionAttempts.id, attemptId),
      eq(practicalSubmissions.studentId, studentId),
    )).limit(1)
  if (!rows[0]) return null
  const assets = await db.select().from(practicalSubmissionAssets)
    .where(eq(practicalSubmissionAssets.attemptId, attemptId))
    .orderBy(asc(practicalSubmissionAssets.createdAt))
  return { ...rows[0], assets }
}

export async function markPracticalAttemptSubmitted(input: { attemptId: string; submissionId: string }) {
  const now = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    const attempts = await tx.update(practicalSubmissionAttempts).set({ status: 'submitted', submittedAt: now, updatedAt: now })
      .where(and(eq(practicalSubmissionAttempts.id, input.attemptId), eq(practicalSubmissionAttempts.status, 'uploading')))
      .returning({ id: practicalSubmissionAttempts.id })
    const submissions = await tx.update(practicalSubmissions).set({ status: 'submitted', updatedAt: now })
      .where(and(
        eq(practicalSubmissions.id, input.submissionId),
        eq(practicalSubmissions.latestAttemptId, input.attemptId),
        eq(practicalSubmissions.status, 'uploading'),
      )).returning({ id: practicalSubmissions.id })
    if (attempts.length !== 1 || submissions.length !== 1) throw new Error('PRACTICAL_FINALIZE_CONFLICT')
    await tx.update(practicalSubmissionAssets).set({ uploadStatus: 'verified', uploadedAt: now, updatedAt: now })
      .where(eq(practicalSubmissionAssets.attemptId, input.attemptId))
  })
}

export async function findRetainedAttempts(submissionId: string) {
  return db.select().from(practicalSubmissionAttempts)
    .where(and(
      eq(practicalSubmissionAttempts.submissionId, submissionId),
      inArray(practicalSubmissionAttempts.status, ['submitted', 'redo_requested']),
    )).orderBy(desc(practicalSubmissionAttempts.attemptNumber))
}

export async function markAttemptPruning(attemptId: string) {
  const now = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    await tx.update(practicalSubmissionAttempts).set({ status: 'pruning', updatedAt: now })
      .where(eq(practicalSubmissionAttempts.id, attemptId))
    await tx.update(practicalSubmissionAssets).set({ deletionStatus: 'deletion_pending', updatedAt: now })
      .where(eq(practicalSubmissionAssets.attemptId, attemptId))
  })
  return db.select().from(practicalSubmissionAssets).where(eq(practicalSubmissionAssets.attemptId, attemptId))
}

export async function markAttemptPruned(input: { submissionId: string; attemptId: string; attemptNumber: number }) {
  const now = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    const [latestVisibleAttempt] = await tx.select({ id: practicalSubmissionAttempts.id })
      .from(practicalSubmissionAttempts)
      .where(and(
        eq(practicalSubmissionAttempts.submissionId, input.submissionId),
        inArray(practicalSubmissionAttempts.status, ['submitted', 'redo_requested']),
      ))
      .orderBy(desc(practicalSubmissionAttempts.attemptNumber))
      .limit(1)
    if (latestVisibleAttempt && latestVisibleAttempt.id !== input.attemptId) {
      await tx.update(practicalComments).set({ attemptId: latestVisibleAttempt.id })
        .where(eq(practicalComments.attemptId, input.attemptId))
    }
    await tx.update(practicalSubmissionAssets).set({ deletionStatus: 'deleted', deletedAt: now, updatedAt: now })
      .where(eq(practicalSubmissionAssets.attemptId, input.attemptId))
    await tx.update(practicalSubmissionAttempts).set({ status: 'pruned', prunedAt: now, studentNote: null, checklistSnapshot: '{}', updatedAt: now })
      .where(eq(practicalSubmissionAttempts.id, input.attemptId))
    await tx.delete(practicalComments).where(eq(practicalComments.attemptId, input.attemptId))
    await tx.insert(practicalModerationEvents).values({
      id: crypto.randomUUID(),
      submissionId: input.submissionId,
      attemptId: input.attemptId,
      eventType: 'attempt_pruned',
      metadata: JSON.stringify({ attemptNumber: input.attemptNumber }),
      createdAt: now,
    })
  })
}

export async function findPendingPracticalDeletions() {
  return db.select({
    assetId: practicalSubmissionAssets.id,
    objectKey: practicalSubmissionAssets.objectKey,
    attemptId: practicalSubmissionAttempts.id,
    attemptNumber: practicalSubmissionAttempts.attemptNumber,
    submissionId: practicalSubmissionAttempts.submissionId,
  }).from(practicalSubmissionAssets)
    .innerJoin(practicalSubmissionAttempts, eq(practicalSubmissionAssets.attemptId, practicalSubmissionAttempts.id))
    .where(and(
      eq(practicalSubmissionAssets.deletionStatus, 'deletion_pending'),
      eq(practicalSubmissionAttempts.status, 'pruning'),
    ))
    .orderBy(asc(practicalSubmissionAssets.updatedAt))
    .limit(50)
}

export async function getPracticalSubmissionAccess(submissionId: string, actor: LearningSession) {
  const viewerClassroomId = actor.role === 'student' ? await currentStudentClassroomId(actor.id) : null
  const [row] = await db.select({
    submission: practicalSubmissions,
    studentName: learningUsers.name,
    currentTeacherId: studentProfiles.teacherId,
    activityTitle: practicalActivityVersions.title,
    lessonKey: practicalActivityVersions.lessonKey,
    activityKey: practicalActivityVersions.activityKey,
  }).from(practicalSubmissions)
    .innerJoin(learningUsers, eq(practicalSubmissions.studentId, learningUsers.id))
    .innerJoin(studentProfiles, eq(practicalSubmissions.studentId, studentProfiles.userId))
    .innerJoin(practicalActivityVersions, eq(practicalSubmissions.activityVersionId, practicalActivityVersions.id))
    .where(and(eq(practicalSubmissions.id, submissionId), ne(practicalSubmissions.status, 'deleted'))).limit(1)
  if (!row) return null
  const authorClassroomId = actor.role === 'student' && row.submission.studentId !== actor.id
    ? await currentStudentClassroomId(row.submission.studentId) : null
  const canAccess = actor.role === 'student'
    ? (row.submission.studentId === actor.id
      || (row.submission.status === 'submitted' || row.submission.status === 'redo_requested'
        || row.submission.status === 'uploading' && row.submission.latestAttemptNumber > 1)
        && row.activityKey === 'creative_build'
        && viewerClassroomId !== null
        && authorClassroomId === viewerClassroomId
        && row.submission.classroomIdAtSubmission === viewerClassroomId)
    : canManageStudent(actor, row.currentTeacherId)
  return canAccess ? row : null
}

export async function getPracticalSubmissionDetail(submissionId: string) {
  const attempts = await db.select().from(practicalSubmissionAttempts)
    .where(and(eq(practicalSubmissionAttempts.submissionId, submissionId), inArray(practicalSubmissionAttempts.status, ['submitted', 'redo_requested'])))
    .orderBy(desc(practicalSubmissionAttempts.attemptNumber)).limit(2)
  const attemptIds = attempts.map((attempt) => attempt.id)
  const [assets, comments] = attemptIds.length === 0 ? [[], []] : await Promise.all([
    db.select().from(practicalSubmissionAssets).where(and(
      inArray(practicalSubmissionAssets.attemptId, attemptIds),
      eq(practicalSubmissionAssets.deletionStatus, 'retained'),
      eq(practicalSubmissionAssets.uploadStatus, 'verified'),
    )),
    db.select({
      id: practicalComments.id,
      attemptId: practicalComments.attemptId,
      authorId: practicalComments.authorId,
      authorName: learningUsers.name,
      authorRole: learningUsers.role,
      kind: practicalComments.commentKind,
      body: practicalComments.body,
      mediaObjectKey: practicalComments.mediaObjectKey,
      mediaKind: practicalComments.mediaKind,
      mediaMimeType: practicalComments.mediaMimeType,
      mediaFileName: practicalComments.mediaFileName,
      createdAt: practicalComments.createdAt,
    }).from(practicalComments)
      .innerJoin(learningUsers, eq(practicalComments.authorId, learningUsers.id))
      .where(inArray(practicalComments.attemptId, attemptIds))
      .orderBy(asc(practicalComments.createdAt)),
  ])
  return { attempts, assets, comments }
}

export async function addPracticalComment(input: { submissionId: string; attemptId: string; actorId: string; body: string; media?: { objectKey: string; kind: 'image' | 'video'; mimeType: string; fileName: string } }) {
  const body = input.body.trim().replace(/\s+/g, ' ')
  if (body) normalizePracticalComment(body)
  else if (!input.media) normalizePracticalComment(body)
  const now = Math.floor(Date.now() / 1000)
  const id = crypto.randomUUID()
  await db.insert(practicalComments).values({ id, submissionId: input.submissionId, attemptId: input.attemptId, authorId: input.actorId, commentKind: 'feedback', body, mediaObjectKey: input.media?.objectKey ?? null, mediaKind: input.media?.kind ?? null, mediaMimeType: input.media?.mimeType ?? null, mediaFileName: input.media?.fileName ?? null, createdAt: now })
  return { id, body, createdAt: now }
}

export async function updatePracticalPostNote(input: { submissionId: string; studentId: string; note: string | null }) {
  const normalized = input.note?.trim() || null
  const [attempt] = await db.select({ id: practicalSubmissionAttempts.id })
    .from(practicalSubmissionAttempts)
    .innerJoin(practicalSubmissions, eq(practicalSubmissionAttempts.submissionId, practicalSubmissions.id))
    .where(and(
      eq(practicalSubmissionAttempts.submissionId, input.submissionId),
      eq(practicalSubmissions.studentId, input.studentId),
      ne(practicalSubmissions.status, 'deleted'),
      inArray(practicalSubmissionAttempts.status, ['submitted', 'redo_requested']),
    ))
    .orderBy(desc(practicalSubmissionAttempts.attemptNumber))
    .limit(1)
  if (!attempt) return null
  const now = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    await tx.update(practicalSubmissionAttempts).set({ studentNote: normalized, updatedAt: now }).where(eq(practicalSubmissionAttempts.id, attempt.id))
    await tx.update(practicalSubmissions).set({ updatedAt: now }).where(eq(practicalSubmissions.id, input.submissionId))
  })
  return { note: normalized, updatedAt: now }
}

export async function deletePracticalSubmissionRecord(submissionId: string, studentId: string) {
  return db.transaction(async (tx) => {
    const [submission] = await tx.select({ id: practicalSubmissions.id }).from(practicalSubmissions).where(and(
      eq(practicalSubmissions.id, submissionId),
      eq(practicalSubmissions.studentId, studentId),
      ne(practicalSubmissions.status, 'deleted'),
    )).limit(1)
    if (!submission) return null
    const assets = await tx.select({ objectKey: practicalSubmissionAssets.objectKey })
      .from(practicalSubmissionAssets)
      .innerJoin(practicalSubmissionAttempts, eq(practicalSubmissionAssets.attemptId, practicalSubmissionAttempts.id))
      .where(eq(practicalSubmissionAttempts.submissionId, submissionId))
    const objectKeys = assets.map((asset) => asset.objectKey)
    const commentMedia = await tx.select({ objectKey: practicalComments.mediaObjectKey })
      .from(practicalComments).where(eq(practicalComments.submissionId, submissionId))
    objectKeys.push(...commentMedia.flatMap((item) => item.objectKey ? [item.objectKey] : []))
    if (objectKeys.length) {
      await tx.insert(objectStorageDeletionOutbox).values(createObjectDeletionOutboxRows({
        objectKeys,
        reason: 'student_post_delete',
        subjectId: submissionId,
      })).onConflictDoNothing()
    }
    await tx.delete(practicalSubmissions).where(eq(practicalSubmissions.id, submissionId))
    return objectKeys
  })
}

export async function requestPracticalRedo(input: { submissionId: string; expectedAttemptId: string; actorId: string; reason: string }) {
  const reason = normalizeRedoReason(input.reason)
  const now = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    const updatedSubmission = await tx.update(practicalSubmissions).set({ status: 'redo_requested', lastTeacherActionAt: now, updatedAt: now })
      .where(and(
        eq(practicalSubmissions.id, input.submissionId),
        eq(practicalSubmissions.status, 'submitted'),
        eq(practicalSubmissions.latestAttemptId, input.expectedAttemptId),
      )).returning({ id: practicalSubmissions.id })
    if (updatedSubmission.length !== 1) throw new Error('PRACTICAL_REDO_CONFLICT')
    await tx.update(practicalSubmissionAttempts).set({ status: 'redo_requested', redoRequestedAt: now, updatedAt: now })
      .where(eq(practicalSubmissionAttempts.id, input.expectedAttemptId))
    await tx.insert(practicalComments).values({
      id: crypto.randomUUID(),
      submissionId: input.submissionId,
      attemptId: input.expectedAttemptId,
      authorId: input.actorId,
      commentKind: 'redo_reason',
      body: reason,
      createdAt: now,
    })
    await tx.insert(practicalModerationEvents).values({
      id: crypto.randomUUID(),
      submissionId: input.submissionId,
      attemptId: input.expectedAttemptId,
      actorId: input.actorId,
      eventType: 'redo_requested',
      metadata: '{}',
      createdAt: now,
    })
  })
  return { reason, createdAt: now }
}

export async function listManagedPracticalSubmissions(actor: LearningSession) {
  const where = actor.role === 'teacher' ? eq(studentProfiles.teacherId, actor.id) : undefined
  const submissions = await db.select({
    id: practicalSubmissions.id,
    studentId: practicalSubmissions.studentId,
    studentName: learningUsers.name,
    activityVersionId: practicalSubmissions.activityVersionId,
    activityTitle: practicalActivityVersions.title,
    lessonKey: practicalActivityVersions.lessonKey,
    activityKey: practicalActivityVersions.activityKey,
    status: practicalSubmissions.status,
    latestAttemptId: practicalSubmissions.latestAttemptId,
    latestAttemptNumber: practicalSubmissions.latestAttemptNumber,
    updatedAt: practicalSubmissions.updatedAt,
    teacherViewedAt: practicalSubmissionAttempts.teacherViewedAt,
  }).from(practicalSubmissions)
    .innerJoin(learningUsers, eq(practicalSubmissions.studentId, learningUsers.id))
    .innerJoin(studentProfiles, eq(practicalSubmissions.studentId, studentProfiles.userId))
    .innerJoin(practicalActivityVersions, eq(practicalSubmissions.activityVersionId, practicalActivityVersions.id))
    .leftJoin(practicalSubmissionAttempts, eq(practicalSubmissions.latestAttemptId, practicalSubmissionAttempts.id))
    .where(and(where, ne(practicalSubmissions.status, 'deleted')))
    .orderBy(desc(practicalSubmissions.updatedAt))
  const attemptIds = submissions.flatMap((item) => item.latestAttemptId ? [item.latestAttemptId] : [])
  if (attemptIds.length === 0) return submissions.map((item) => ({ ...item, commentCount: 0, teacherCommentCount: 0 }))
  const comments = await db.select({
    attemptId: practicalComments.attemptId,
    total: sql<number>`count(*)`,
    teacher: sql<number>`sum(case when ${learningUsers.role} in ('teacher', 'admin') then 1 else 0 end)`,
  })
    .from(practicalComments)
    .innerJoin(learningUsers, eq(practicalComments.authorId, learningUsers.id))
    .where(inArray(practicalComments.attemptId, attemptIds))
    .groupBy(practicalComments.attemptId)
  const counts = new Map(comments.map((item) => [item.attemptId, item]))
  return submissions.map((item) => ({
    ...item,
    commentCount: item.latestAttemptId ? counts.get(item.latestAttemptId)?.total ?? 0 : 0,
    teacherCommentCount: item.latestAttemptId ? counts.get(item.latestAttemptId)?.teacher ?? 0 : 0,
  }))
}

export async function markPracticalAttemptViewed(attemptId: string) {
  const now = Math.floor(Date.now() / 1000)
  await db.update(practicalSubmissionAttempts).set({ teacherViewedAt: now, updatedAt: now })
    .where(and(eq(practicalSubmissionAttempts.id, attemptId), isNull(practicalSubmissionAttempts.teacherViewedAt)))
}
