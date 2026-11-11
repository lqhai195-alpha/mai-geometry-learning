import { createHmac, timingSafeEqual } from 'node:crypto'
import { getSessionSecret } from '@/core/security/sessionConfig'
import { createClassroomExamSchema, type CreateClassroomExam } from '../domain/exam'
import { parseAssessmentSnapshot } from '../domain/session'

const PREVIEW_LIFETIME_SECONDS = 30 * 60

type PreviewPayload = {
  version: 1
  expiresAt: number
  creatorId: string
  classroomId: string
  config: CreateClassroomExam
  snapshot: string
}

function signature(payload: string) {
  const secret = getSessionSecret()
  if (!secret) throw new Error('AUTH_SECRET chưa được cấu hình.')
  return createHmac('sha256', secret).update(`classroom-exam-preview:${payload}`).digest('base64url')
}

export function createExamPreviewToken(input: Omit<PreviewPayload, 'version' | 'expiresAt'>) {
  const payload = Buffer.from(JSON.stringify({
    ...input,
    version: 1,
    expiresAt: Math.floor(Date.now() / 1000) + PREVIEW_LIFETIME_SECONDS,
  } satisfies PreviewPayload)).toString('base64url')
  return `${payload}.${signature(payload)}`
}

export function verifyExamPreviewToken(token: string, input: {
  creatorId: string
  classroomId: string
  config: CreateClassroomExam
}) {
  if (token.length > 500_000) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, signed] = parts
  if (!payload || !signed) return null
  const actual = Buffer.from(signed, 'base64url')
  const expected = Buffer.from(signature(payload), 'base64url')
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  try {
    const preview = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as PreviewPayload
    if (preview.version !== 1 || preview.expiresAt < Math.floor(Date.now() / 1000)) return null
    if (preview.creatorId !== input.creatorId || preview.classroomId !== input.classroomId) return null
    if (!createClassroomExamSchema.safeParse(preview.config).success) return null
    if (JSON.stringify(preview.config) !== JSON.stringify(input.config)) return null
    const snapshot = parseAssessmentSnapshot(preview.snapshot)
    if (!snapshot || snapshot.questions.length !== input.config.questionCount) return null
    return preview.snapshot
  } catch {
    return null
  }
}
