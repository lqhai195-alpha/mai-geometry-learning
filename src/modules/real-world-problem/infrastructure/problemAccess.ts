import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { realWorldProblems } from '@/db/schema'
import { resolveAssessmentAttribution } from '@/modules/assessment/infrastructure/assessmentAttribution'
import { studentCanAccessAssignment } from '@/modules/classroom/infrastructure/studentAssignmentAccess'

const RECTANGULAR_PRISM_STARTERS = [
  {
    templateKey: 'gift-wrap',
    sortOrder: 1,
    prompt: 'Một hộp quà hình hộp chữ nhật có chiều dài 40 cm, chiều rộng 25 cm, chiều cao 15 cm. Người ta muốn bọc kín hộp bằng giấy gói quà. Nếu cần thêm 10% diện tích giấy để gấp mép và dán, hãy cho biết cần chuẩn bị tối thiểu bao nhiêu giấy gói quà?',
    imageObjectKey: 'public:/real-world/rectangular-prism/gift-box-open.webp',
    imageFileName: 'Hộp quà hình hộp chữ nhật',
  },
  {
    templateKey: 'aquarium-glass',
    sortOrder: 2,
    prompt: 'Một bể cá hình hộp chữ nhật không có nắp, dài 80 cm, rộng 40 cm, cao 50 cm. Nếu giá kính là 180.000 đồng/m², hãy tính tiền kính cần mua, chưa kể hao hụt và tiền công.',
    imageObjectKey: 'public:/real-world/rectangular-prism/aquarium.webp',
    imageFileName: 'Bể cá kính hình hộp chữ nhật không có nắp',
  },
] as const

export async function listTeacherProblems(teacherId: string, lessonKey: string) {
  const where = and(eq(realWorldProblems.teacherId, teacherId), eq(realWorldProblems.lessonKey, lessonKey))
  const orderedProblems = () => db.select().from(realWorldProblems).where(where)
    .orderBy(asc(realWorldProblems.sortOrder), asc(realWorldProblems.createdAt), asc(realWorldProblems.id))
  const existing = await orderedProblems()
  if (lessonKey === 'rectangular_prism') {
    const now = Math.floor(Date.now() / 1000)
    let added = false
    for (const starter of RECTANGULAR_PRISM_STARTERS) {
      if (existing.some((problem) => problem.templateKey === starter.templateKey)) continue
      await db.insert(realWorldProblems).values({
        id: crypto.randomUUID(), teacherId, lessonKey, ...starter,
        imageMimeType: 'image/webp', createdAt: now, updatedAt: now,
      }).onConflictDoNothing()
      added = true
    }
    if (added) return orderedProblems()
  }
  return existing
}

export async function studentProblemTeacher(studentId: string, lessonKey: string, assignmentId: string | null) {
  if (assignmentId && !await studentCanAccessAssignment({ studentId, assignmentId, lessonKey })) {
    return { forbidden: true as const, teacherId: null }
  }
  const attribution = await resolveAssessmentAttribution({ studentId, assignmentId })
  return { forbidden: false as const, teacherId: attribution.teacherId }
}
