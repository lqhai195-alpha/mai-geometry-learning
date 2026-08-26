/**
 * GET /api/exercises/remediation
 * Fetch remediation exercises from exerciseBank for weak topics
 * Query params:
 *   topic   (recognition|objects|formulas|matching) — required
 *   shape   (cube, ...) — default 'cube'
 *   limit   — default 5
 *   exclude — comma-separated IDs to exclude (already answered correctly)
 */

import { NextRequest, NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { GradedTopic } from '@/modules/assessment/domain/question'
import { selectPublishedRemediation } from '@/modules/assessment/infrastructure/questionBankRepository'

const REMEDIATION_TOPICS: readonly GradedTopic[] = ['recognition', 'objects', 'formulas', 'matching']

function isRemediationTopic(value: string): value is GradedTopic {
  return REMEDIATION_TOPICS.includes(value as GradedTopic)
}

export async function GET(req: NextRequest) {
  if (!isDbConfigured()) {
    return NextResponse.json({ exercises: [] })
  }

  try {
    const auth = await requireLearningRole('student')
    if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh được tải bài luyện tập.' }, { status: auth.status })
    const searchParams = req.nextUrl.searchParams
    const topic = searchParams.get('topic')
    const shape = searchParams.get('shape') || 'cube'
    const requestedLimit = Number.parseInt(searchParams.get('limit') || '5', 10)
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 10) : 5
    const excludeParam = searchParams.get('exclude') || ''

    if (!topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 })
    }

    if (!isRemediationTopic(topic)) {
      return NextResponse.json({ error: 'Invalid topic' }, { status: 400 })
    }

    if (!isCoreLessonKey(shape)) {
      return NextResponse.json({ error: 'Invalid shape' }, { status: 400 })
    }

    // Parse excluded IDs (strip the 'remediation-' prefix added by the client)
    const excludeIds = excludeParam
      ? excludeParam.split(',').map((id) => id.trim().replace(/^remediation-/, '')).filter(Boolean)
      : []

    // Use the shared repository selector so archived/draft rows can never be
    // returned by a route-specific query.
    const exercises = await selectPublishedRemediation({
      shapeKey: shape,
      topic,
      excludeQuestionIds: excludeIds,
      count: limit,
    })

    const parsedExercises = exercises.map((exercise) => ({
      id: exercise.id,
      shapeKey: exercise.shapeKey,
      topic: exercise.topic,
      questionType: exercise.type,
      difficulty: exercise.difficulty,
      prompt: exercise.prompt,
      options: exercise.options ?? null,
    }))

    return NextResponse.json({ exercises: parsedExercises })
  } catch (error) {
    console.error('Error fetching remediation exercises:', error)
    return NextResponse.json(
      { error: 'Failed to fetch exercises' },
      { status: 500 }
    )
  }
}
