import { resolveAssessmentAttribution } from '@/modules/assessment/infrastructure/assessmentAttribution'
import {
  assertCanCreatePracticalAttempt,
  assertPracticalActivitySubmittable,
  practicalAssetKind,
  selectPracticalAttemptsToPrune,
  validatePracticalAssets,
  type PracticalAssetInput,
} from '../domain/practicalProject'
import { getPracticalActivity } from '../domain/activityRegistry'
import type { MediaStorage } from '../infrastructure/mediaStorage'
import { drainObjectStorageDeletionOutbox } from '../infrastructure/objectDeletionOutbox'
import {
  createPracticalAttemptRecords,
  deletePracticalSubmissionRecord,
  ensurePracticalActivityVersion,
  findPracticalSubmissionByIdForStudent,
  findUploadingPracticalSubmissionForStudent,
  findPendingPracticalDeletions,
  findRetainedAttempts,
  getAttemptForFinalize,
  getUploadingPracticalAttemptForRetry,
  markAttemptPruned,
  markAttemptPruning,
  markPracticalAttemptSubmitted,
} from '../infrastructure/practicalRepository'

function safeFileName(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80) || 'media'
}

export async function createPracticalAttempt(input: {
  studentId: string
  activityVersionId: string
  assignmentId?: string | null
  checklist: Record<string, boolean>
  studentNote?: string | null
  assets: PracticalAssetInput[]
  storage: MediaStorage
  existingSubmissionId?: string | null
  allowPostEdit?: boolean
}) {
  const activity = getPracticalActivity(input.activityVersionId)
  if (!activity) throw new Error('PRACTICAL_ACTIVITY_NOT_FOUND')
  assertPracticalActivitySubmittable(activity.kind)
  validatePracticalAssets(input.assets)
  await ensurePracticalActivityVersion(activity)
  const existing = input.existingSubmissionId
    ? await findPracticalSubmissionByIdForStudent(input.existingSubmissionId, input.studentId)
    : await findUploadingPracticalSubmissionForStudent(input)
  if (existing?.status === 'uploading') {
    const retry = await getUploadingPracticalAttemptForRetry(existing.id, input.studentId)
    const matches = retry
      && retry.assets.length === input.assets.length
      && retry.assets.every((asset, index) => {
        const requested = input.assets[index]
        return requested
          && asset.originalFileName === requested.name
          && asset.mimeType === requested.mimeType
          && asset.byteSize === requested.byteSize
      })
    if (!retry || !matches) {
      throw new Error('PRACTICAL_RETRY_MEDIA_MISMATCH')
    }
    const uploadIntents = await Promise.all(retry.assets.map(async (asset) => ({
      assetId: asset.id,
      fileName: asset.originalFileName,
      ...(await input.storage.createUploadIntent({ objectKey: asset.objectKey, mimeType: asset.mimeType, byteSize: asset.byteSize })),
    })))
    return {
      submissionId: existing.id,
      attemptId: retry.attempt.id,
      attemptNumber: retry.attempt.attemptNumber,
      uploadIntents,
      reused: true,
    }
  }
  if (!input.allowPostEdit || !existing || existing.status !== 'submitted') {
    assertCanCreatePracticalAttempt((existing?.status as 'uploading' | 'submitted' | 'redo_requested' | undefined) ?? null)
  }
  const attribution = await resolveAssessmentAttribution({ studentId: input.studentId, assignmentId: input.assignmentId })
  const preparedAssets = input.assets.map((asset) => {
    const id = crypto.randomUUID()
    const kind = practicalAssetKind(asset.mimeType)
    if (!kind) throw new Error('PRACTICAL_MEDIA_TYPE_INVALID')
    return {
      ...asset,
      id,
      kind,
      objectKey: `practical/${input.studentId}/${input.activityVersionId}/{attemptId}/${id}-${safeFileName(asset.name)}`,
    }
  })
  const records = await createPracticalAttemptRecords({
    ...input,
    assets: preparedAssets,
    attribution,
    existingSubmissionId: existing?.id ?? null,
    expectedStatus: existing?.status as 'redo_requested' | null ?? null,
  })
  const uploadIntents = await Promise.all(preparedAssets.map(async (asset) => {
    const objectKey = asset.objectKey.replace('{attemptId}', records.attemptId)
    return {
      assetId: asset.id,
      fileName: asset.name,
      ...(await input.storage.createUploadIntent({ objectKey, mimeType: asset.mimeType, byteSize: asset.byteSize })),
    }
  }))
  return { ...records, uploadIntents, reused: false }
}

export async function deletePracticalSubmission(input: {
  submissionId: string
  studentId: string
  storage: MediaStorage
}) {
  const objectKeys = await deletePracticalSubmissionRecord(input.submissionId, input.studentId)
  if (!objectKeys) throw new Error('PRACTICAL_SUBMISSION_NOT_FOUND')
  if (objectKeys.length) {
    await drainObjectStorageDeletionOutbox({ storage: input.storage, objectKeys })
  }
  return { deleted: true }
}

export function matchesMagicBytes(mimeType: string, bytes: Uint8Array): boolean {
  if (mimeType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (mimeType === 'image/png') return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  if (mimeType === 'image/webp') return String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  if (mimeType === 'image/gif') return ['GIF87a', 'GIF89a'].includes(String.fromCharCode(...bytes.slice(0, 6)))
  if (mimeType === 'image/avif') return String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp' && ['avif', 'avis'].includes(String.fromCharCode(...bytes.slice(8, 12)))
  if (mimeType === 'image/bmp') return String.fromCharCode(...bytes.slice(0, 2)) === 'BM'
  if (mimeType === 'video/mp4') return String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp'
  return false
}

function mp4DurationFromBytes(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index <= bytes.length - 36; index += 1) {
    if (bytes[index] !== 0x6d || bytes[index + 1] !== 0x76 || bytes[index + 2] !== 0x68 || bytes[index + 3] !== 0x64) continue
    const version = bytes[index + 4]
    const timescaleOffset = version === 1 ? index + 24 : index + 16
    const durationOffset = version === 1 ? index + 28 : index + 20
    if (durationOffset + (version === 1 ? 8 : 4) > bytes.length) continue
    const timescale = view.getUint32(timescaleOffset)
    if (timescale === 0) continue
    const duration = version === 1
      ? Number(view.getBigUint64(durationOffset))
      : view.getUint32(durationOffset)
    const seconds = duration / timescale
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null
  }
  return null
}

async function verifyMp4Duration(storage: MediaStorage, objectKey: string, byteSize: number): Promise<boolean> {
  const rangeSize = Math.min(byteSize, 1024 * 1024)
  const first = await storage.getRange(objectKey, 0, rangeSize)
  let duration = first ? mp4DurationFromBytes(first) : null
  if (duration == null && byteSize > rangeSize) {
    const last = await storage.getRange(objectKey, Math.max(0, byteSize - rangeSize), rangeSize)
    duration = last ? mp4DurationFromBytes(last) : null
  }
  return duration != null && duration <= 60.25
}

export async function retryPendingPracticalDeletions(storage: MediaStorage) {
  try {
    await drainObjectStorageDeletionOutbox({ storage })
  } catch {
    // Account-purge cleanup has its own durable retry state. Do not prevent a
    // student from finalizing a new submission when maintenance is unavailable.
    console.error('[practical] durable media cleanup could not run')
  }
  const pending = await findPendingPracticalDeletions()
  const groups = new Map<string, typeof pending>()
  for (const item of pending) groups.set(item.attemptId, [...(groups.get(item.attemptId) ?? []), item])
  for (const [attemptId, assets] of groups) {
    try {
      await Promise.all(assets.map((asset) => storage.delete(asset.objectKey)))
      const first = assets[0]
      if (first) await markAttemptPruned({ submissionId: first.submissionId, attemptId, attemptNumber: first.attemptNumber })
    } catch {
      console.error('[practical] pending media deletion still failed')
    }
  }
}

export async function finalizePracticalAttempt(input: { attemptId: string; studentId: string; storage: MediaStorage }) {
  await retryPendingPracticalDeletions(input.storage)
  const record = await getAttemptForFinalize(input.attemptId, input.studentId)
  if (!record) throw new Error('PRACTICAL_ATTEMPT_NOT_FOUND')
  if (record.attempt.status === 'submitted') return { repeated: true, submissionId: record.submission.id }
  if (record.attempt.status !== 'uploading' || record.submission.latestAttemptId !== record.attempt.id || record.submission.status !== 'uploading') {
    throw new Error('PRACTICAL_FINALIZE_CONFLICT')
  }
  for (const asset of record.assets) {
    const [metadata, header] = await Promise.all([
      input.storage.head(asset.objectKey),
      input.storage.getRange(asset.objectKey, 0, 16),
    ])
    const durationValid = asset.assetKind !== 'video'
      || (metadata ? await verifyMp4Duration(input.storage, asset.objectKey, metadata.byteSize) : false)
    if (!metadata || metadata.byteSize !== asset.byteSize || metadata.contentType !== asset.mimeType || !header || !matchesMagicBytes(asset.mimeType, header) || !durationValid) {
      throw new Error('PRACTICAL_UPLOAD_VERIFICATION_FAILED')
    }
  }
  await markPracticalAttemptSubmitted({ attemptId: record.attempt.id, submissionId: record.submission.id })

  const attempts = await findRetainedAttempts(record.submission.id)
  const pruneIds = selectPracticalAttemptsToPrune(attempts.map((attempt) => ({
    id: attempt.id,
    attemptNumber: attempt.attemptNumber,
    status: attempt.status as 'submitted' | 'redo_requested',
  })))
  for (const attemptId of pruneIds) {
    const attempt = attempts.find((item) => item.id === attemptId)
    if (!attempt) continue
    const assets = await markAttemptPruning(attemptId)
    try {
      await Promise.all(assets.map((asset) => input.storage.delete(asset.objectKey)))
      await markAttemptPruned({ submissionId: record.submission.id, attemptId, attemptNumber: attempt.attemptNumber })
    } catch {
      console.error('[practical] media pruning will be retried')
    }
  }
  return { repeated: false, submissionId: record.submission.id }
}
