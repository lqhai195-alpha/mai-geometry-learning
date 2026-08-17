export type PracticeAttempt = {
  id: string
  studentId: string
  shapeKey: string
  source: string
  assessmentUnitKey?: string | null
  exerciseId: string | null
  assignmentId: string | null
  score: number
  total: number
  createdAt: number
}

export type StudentPracticeSummary = {
  studentId: string
  completedQuizCount: number
  averageScore10: number | null
  bestScore10: number | null
  latestSubmissionAt: number | null
}

export type StudentExamSummary = {
  studentId: string
  completedExamCount: number
  averageScore10: number | null
  bestScore10: number | null
  latestSubmissionAt: number | null
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function practiceIdentity(attempt: PracticeAttempt): string {
  if (attempt.assessmentUnitKey) return attempt.assessmentUnitKey
  if (attempt.assignmentId) return `assignment:${attempt.assignmentId}`
  if (attempt.exerciseId) return `exercise:${attempt.exerciseId}`
  return `${attempt.source}:${attempt.shapeKey}`
}

function isLaterAttempt(candidate: PracticeAttempt, current: PracticeAttempt): boolean {
  return candidate.createdAt > current.createdAt
    || (candidate.createdAt === current.createdAt && candidate.id > current.id)
}

export function summarizeLatestPracticeAttempts(attempts: PracticeAttempt[]): Map<string, StudentPracticeSummary> {
  const latestAttempts = new Map<string, PracticeAttempt>()

  for (const attempt of attempts) {
    if (attempt.source === 'remediation' || attempt.source === 'classroom_exam' || attempt.total <= 0) continue
    const key = `${attempt.studentId}:${practiceIdentity(attempt)}`
    const current = latestAttempts.get(key)
    if (!current || isLaterAttempt(attempt, current)) latestAttempts.set(key, attempt)
  }

  const attemptsByStudent = new Map<string, PracticeAttempt[]>()
  for (const attempt of latestAttempts.values()) {
    const studentAttempts = attemptsByStudent.get(attempt.studentId) ?? []
    studentAttempts.push(attempt)
    attemptsByStudent.set(attempt.studentId, studentAttempts)
  }

  const summaries = new Map<string, StudentPracticeSummary>()
  for (const [studentId, studentAttempts] of attemptsByStudent) {
    const scores = studentAttempts.map((attempt) => attempt.score / attempt.total * 10)
    summaries.set(studentId, {
      studentId,
      completedQuizCount: studentAttempts.length,
      averageScore10: roundOneDecimal(scores.reduce((sum, score) => sum + score, 0) / scores.length),
      bestScore10: roundOneDecimal(Math.max(...scores)),
      latestSubmissionAt: Math.max(...studentAttempts.map((attempt) => attempt.createdAt)),
    })
  }

  return summaries
}

export function summarizeLatestExamAttempts(attempts: PracticeAttempt[]): Map<string, StudentExamSummary> {
  const latestAttempts = new Map<string, PracticeAttempt>()

  for (const attempt of attempts) {
    if (attempt.source !== 'classroom_exam' || attempt.total <= 0) continue
    const key = `${attempt.studentId}:${practiceIdentity(attempt)}`
    const current = latestAttempts.get(key)
    if (!current || isLaterAttempt(attempt, current)) latestAttempts.set(key, attempt)
  }

  const attemptsByStudent = new Map<string, PracticeAttempt[]>()
  for (const attempt of latestAttempts.values()) {
    const studentAttempts = attemptsByStudent.get(attempt.studentId) ?? []
    studentAttempts.push(attempt)
    attemptsByStudent.set(attempt.studentId, studentAttempts)
  }

  const summaries = new Map<string, StudentExamSummary>()
  for (const [studentId, studentAttempts] of attemptsByStudent) {
    const scores = studentAttempts.map((attempt) => attempt.score / attempt.total * 10)
    summaries.set(studentId, {
      studentId,
      completedExamCount: studentAttempts.length,
      averageScore10: roundOneDecimal(scores.reduce((sum, score) => sum + score, 0) / scores.length),
      bestScore10: roundOneDecimal(Math.max(...scores)),
      latestSubmissionAt: Math.max(...studentAttempts.map((attempt) => attempt.createdAt)),
    })
  }

  return summaries
}

export function averageStudentScores(summaries: Iterable<StudentPracticeSummary>): number | null {
  const scores = Array.from(summaries)
    .map((summary) => summary.averageScore10)
    .filter((score): score is number => score !== null)
  if (scores.length === 0) return null
  return roundOneDecimal(scores.reduce((sum, score) => sum + score, 0) / scores.length)
}
