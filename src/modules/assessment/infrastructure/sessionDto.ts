import type { AssessmentSessionDraftRow, AssessmentSessionRow } from '@/db/schema'
import { parseAssessmentSnapshot } from '../domain/session'
import { toPublicQuestions } from '../domain/publicQuestion'

function parseAnswers(value: string | null | undefined): Record<string, string> {
  try {
    const parsed = JSON.parse(value ?? '{}') as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, string>
      : {}
  } catch {
    return {}
  }
}

export function assessmentSessionDto(session: AssessmentSessionRow, draft?: AssessmentSessionDraftRow | null) {
  const snapshot = parseAssessmentSnapshot(session.questionSnapshot)
  if (!snapshot) return null
  return {
    id: session.id,
    shapeKey: session.shapeKey,
    source: session.source,
    blueprint: session.blueprint,
    assignmentId: session.assignmentId,
    exerciseId: session.exerciseId,
    classroomExamId: session.classroomExamId,
    startedAt: session.startedAt ?? session.createdAt,
    deadlineAt: session.deadlineAt,
    expiresAt: session.expiresAt,
    status: session.status,
    questions: toPublicQuestions(snapshot.questions),
    draft: {
      answers: parseAnswers(draft?.answers),
      currentQuestionId: draft?.currentQuestionId ?? null,
      revision: draft?.revision ?? 0,
      updatedAt: draft?.updatedAt ?? session.createdAt,
    },
  }
}
