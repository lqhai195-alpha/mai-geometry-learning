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
import { createClient } from '@libsql/client/http'
import { drizzle } from 'drizzle-orm/libsql/http'
import { exerciseBank } from '@/db/schema'
import { eq, and, sql, notInArray } from 'drizzle-orm'
import { requireLearningRole } from '@/lib/learningAuth'

const url = process.env.TURSO_URL?.trim()
const authToken = process.env.TURSO_AUTH_TOKEN?.trim()
const db = url ? drizzle(createClient({ url, authToken })) : null

export async function GET(req: NextRequest) {
  if (!db) {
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

    if (!['recognition', 'objects', 'formulas', 'matching'].includes(topic)) {
      return NextResponse.json({ error: 'Invalid topic' }, { status: 400 })
    }

    // Parse excluded IDs (strip the 'remediation-' prefix added by the client)
    const excludeIds = excludeParam
      ? excludeParam.split(',').map((id) => id.trim().replace(/^remediation-/, '')).filter(Boolean)
      : []

    // Build where conditions
    const baseConditions = and(
      eq(exerciseBank.topic, topic),
      eq(exerciseBank.shapeKey, shape)
    )
    const whereConditions = excludeIds.length > 0
      ? and(baseConditions, notInArray(exerciseBank.id, excludeIds))
      : baseConditions

    // Fetch random exercises, excluding already-correct ones
    const exercises = await db
      .select()
      .from(exerciseBank)
      .where(whereConditions)
      .orderBy(sql`RANDOM()`)
      .limit(limit)

    // Parse JSON fields
    const parsedExercises = exercises.map((ex) => ({
      id: ex.id,
      shapeKey: ex.shapeKey,
      topic: ex.topic,
      questionType: ex.questionType,
      difficulty: ex.difficulty,
      prompt: ex.prompt,
      options: ex.options ? JSON.parse(ex.options) : null,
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
