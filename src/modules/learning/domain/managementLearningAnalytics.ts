export type LearningAnalyticsAttempt = {
  id: string
  studentId: string
  score: number
  total: number
  createdAt: number
}

export type LearningAnalyticsAttemptSummary = {
  attemptCount: number
  latestScore: number | null
  latestTotal: number | null
  latestScore10: number | null
  bestScore10: number | null
  latestAt: number | null
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

export function summarizeLearningAnalyticsAttempts(
  attempts: LearningAnalyticsAttempt[],
): Map<string, LearningAnalyticsAttemptSummary> {
  const byStudent = new Map<string, LearningAnalyticsAttempt[]>()

  for (const attempt of attempts) {
    if (attempt.total <= 0) continue
    const rows = byStudent.get(attempt.studentId) ?? []
    rows.push(attempt)
    byStudent.set(attempt.studentId, rows)
  }

  const summaries = new Map<string, LearningAnalyticsAttemptSummary>()
  for (const [studentId, rows] of byStudent) {
    rows.sort((left, right) => right.createdAt - left.createdAt || right.id.localeCompare(left.id))
    const latest = rows[0]!
    const scores = rows.map((row) => row.score / row.total * 10)
    summaries.set(studentId, {
      attemptCount: rows.length,
      latestScore: latest.score,
      latestTotal: latest.total,
      latestScore10: roundOneDecimal(latest.score / latest.total * 10),
      bestScore10: roundOneDecimal(Math.max(...scores)),
      latestAt: latest.createdAt,
    })
  }

  return summaries
}
