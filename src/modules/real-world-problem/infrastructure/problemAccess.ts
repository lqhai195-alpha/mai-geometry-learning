import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { classroomMemberships, classrooms, realWorldProblems } from '@/db/schema'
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
    const activeClassrooms = await teacherClassrooms(teacherId)
    let added = false
    for (const starter of RECTANGULAR_PRISM_STARTERS) {
      if (existing.some((problem) => problem.templateKey === starter.templateKey)) continue
      await db.insert(realWorldProblems).values({
        id: crypto.randomUUID(), teacherId, lessonKey, ...starter,
        targetClassroomIds: activeClassrooms.length ? JSON.stringify(activeClassrooms.map((classroom) => classroom.id)) : null,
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

export function parseTargetClassroomIds(value: string | null): string[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export async function listStudentProblems(studentId: string, lessonKey: string, assignmentId: string | null) {
  const access = await studentProblemTeacher(studentId, lessonKey, assignmentId)
  if (access.forbidden) return { forbidden: true as const, problems: [] }
  if (access.teacherId) await listTeacherProblems(access.teacherId, lessonKey)
  const memberships = await db.select({ classroomId: classroomMemberships.classroomId, teacherId: classrooms.currentTeacherId })
    .from(classroomMemberships)
    .innerJoin(classrooms, eq(classroomMemberships.classroomId, classrooms.id))
    .where(and(eq(classroomMemberships.studentId, studentId), eq(classroomMemberships.status, 'active'), eq(classrooms.status, 'active')))
  const candidates = await db.select().from(realWorldProblems)
    .where(eq(realWorldProblems.lessonKey, lessonKey))
    .orderBy(asc(realWorldProblems.sortOrder), asc(realWorldProblems.createdAt), asc(realWorldProblems.id))
  const problems = candidates.filter((problem) => {
    if (problem.targetClassroomIds === null) return problem.teacherId === access.teacherId
    const targets = parseTargetClassroomIds(problem.targetClassroomIds)
    return memberships.some((membership) => membership.teacherId === problem.teacherId && targets.includes(membership.classroomId))
  })
  return { forbidden: false as const, problems }
}

export async function teacherClassrooms(teacherId: string) {
  return db.select({ id: classrooms.id, name: classrooms.name, academicYearId: classrooms.academicYearId })
    .from(classrooms)
    .where(and(eq(classrooms.currentTeacherId, teacherId), eq(classrooms.status, 'active')))
}
