import { and, desc, eq, gt, inArray, ne } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  learningUsers,
  practicalActivityVersions,
  practicalComments,
  practicalSubmissions,
  realWorldProblemComments,
  realWorldProblems,
  realWorldProblemSubmissions,
} from '@/db/schema'

type Feedback = { body: string; authorName: string; createdAt: number }

export async function getStudentWork(studentId: string, teacherId?: string) {
  const [practical, realWorld] = await Promise.all([
    db.select({
      id: practicalSubmissions.id,
      activityKey: practicalActivityVersions.activityKey,
      activityTitle: practicalActivityVersions.title,
      lessonKey: practicalActivityVersions.lessonKey,
      status: practicalSubmissions.status,
      latestAttemptNumber: practicalSubmissions.latestAttemptNumber,
      updatedAt: practicalSubmissions.updatedAt,
    }).from(practicalSubmissions)
      .innerJoin(practicalActivityVersions, eq(practicalSubmissions.activityVersionId, practicalActivityVersions.id))
      .where(and(eq(practicalSubmissions.studentId, studentId), eq(practicalActivityVersions.activityKey, 'creative_build'), ne(practicalSubmissions.status, 'deleted'), gt(practicalSubmissions.latestAttemptNumber, 0)))
      .orderBy(desc(practicalSubmissions.updatedAt)),
    db.select({
      id: realWorldProblemSubmissions.id,
      lessonKey: realWorldProblems.lessonKey,
      prompt: realWorldProblems.prompt,
      updatedAt: realWorldProblemSubmissions.updatedAt,
    }).from(realWorldProblemSubmissions)
      .innerJoin(realWorldProblems, eq(realWorldProblemSubmissions.problemId, realWorldProblems.id))
      .where(and(eq(realWorldProblemSubmissions.studentId, studentId), teacherId ? eq(realWorldProblems.teacherId, teacherId) : undefined))
      .orderBy(desc(realWorldProblemSubmissions.updatedAt)),
  ])

  const [practicalFeedback, realWorldFeedback] = await Promise.all([
    practical.length ? db.select({
      targetId: practicalComments.submissionId,
      body: practicalComments.body,
      authorName: learningUsers.name,
      createdAt: practicalComments.createdAt,
    }).from(practicalComments)
      .innerJoin(learningUsers, eq(practicalComments.authorId, learningUsers.id))
      .where(and(inArray(practicalComments.submissionId, practical.map((item) => item.id)), inArray(learningUsers.role, ['teacher', 'admin'])))
      .orderBy(desc(practicalComments.createdAt), desc(practicalComments.id)) : Promise.resolve([]),
    realWorld.length ? db.select({
      targetId: realWorldProblemComments.submissionId,
      body: realWorldProblemComments.body,
      authorName: learningUsers.name,
      createdAt: realWorldProblemComments.createdAt,
    }).from(realWorldProblemComments)
      .innerJoin(learningUsers, eq(realWorldProblemComments.authorId, learningUsers.id))
      .where(and(inArray(realWorldProblemComments.submissionId, realWorld.map((item) => item.id)), eq(learningUsers.role, 'teacher')))
      .orderBy(desc(realWorldProblemComments.createdAt), desc(realWorldProblemComments.id)) : Promise.resolve([]),
  ])
  const latestFeedback = (rows: Array<Feedback & { targetId: string }>) => {
    const byTarget = new Map<string, Feedback>()
    for (const row of rows) if (!byTarget.has(row.targetId)) byTarget.set(row.targetId, row)
    return byTarget
  }
  const practicalBySubmission = latestFeedback(practicalFeedback)
  const realWorldBySubmission = latestFeedback(realWorldFeedback)
  return {
    practical: practical.map((item) => ({
      ...item,
      latestFeedback: practicalBySubmission.get(item.id) ?? null,
    })),
    realWorld: realWorld.map((item) => ({ ...item, latestFeedback: realWorldBySubmission.get(item.id) ?? null })),
  }
}
