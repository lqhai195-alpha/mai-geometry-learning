import type { Client, InValue, Row } from '@libsql/client'
import { z } from 'zod'
import { calculateLatestAttemptMetric } from '../../src/modules/management/domain/invariants'

const academicYearSchema = z.object({
  label: z.string().regex(/^\d{4}-\d{4}$/),
  startAt: z.number().int().positive(),
  endAt: z.number().int().positive(),
  status: z.enum(['planning', 'active']).default('planning'),
  registrationOpen: z.boolean().default(false),
}).refine((year) => year.endAt > year.startAt, 'Academic year endAt must be after startAt')

const classroomMappingSchema = z.object({
  academicYear: z.string().regex(/^\d{4}-\d{4}$/),
  teacherId: z.string().min(1).optional(),
  gradeLevel: z.union([z.literal(7), z.literal(8), z.literal(9), z.null()]),
  targetStatus: z.enum(['planning', 'active', 'closed', 'archived']),
  enrollmentOpen: z.boolean().default(false),
}).refine(
  (classroom) => classroom.gradeLevel !== null || classroom.targetStatus === 'archived',
  'Only archived legacy classrooms may omit gradeLevel',
)

export const managementMappingSchema = z.object({
  operatorUserId: z.string().min(1).optional(),
  academicYears: z.array(academicYearSchema).min(1),
  classrooms: z.record(z.string(), classroomMappingSchema),
  studentTeacherOverrides: z.record(z.string(), z.string().min(1)).default({}),
  assignmentRevisions: z.record(z.string(), z.object({
    lessonKey: z.string().min(1),
    lessonRevision: z.number().int().positive(),
    assessmentBlueprint: z.string().min(1).default('standard'),
  })).default({}),
}).superRefine((mapping, context) => {
  const labels = new Set<string>()
  let registrationOpenCount = 0
  for (const [index, year] of mapping.academicYears.entries()) {
    if (labels.has(year.label)) {
      context.addIssue({ code: 'custom', path: ['academicYears', index, 'label'], message: 'Duplicate academic year label' })
    }
    labels.add(year.label)
    if (year.registrationOpen) registrationOpenCount += 1
  }
  if (registrationOpenCount > 1) {
    context.addIssue({ code: 'custom', path: ['academicYears'], message: 'Only one registration year may be open' })
  }
  for (const [classroomId, classroom] of Object.entries(mapping.classrooms)) {
    if (!labels.has(classroom.academicYear)) {
      context.addIssue({
        code: 'custom',
        path: ['classrooms', classroomId, 'academicYear'],
        message: 'Classroom references an academic year that is not declared',
      })
    }
  }
})

export type ManagementMigrationMapping = z.infer<typeof managementMappingSchema>

type QueryValue = InValue | undefined
type SqlExecutor = Pick<Client, 'execute'>

function asNumber(value: unknown): number {
  if (typeof value === 'bigint') return Number(value)
  if (typeof value === 'number') return value
  if (typeof value === 'string') return Number(value)
  return 0
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : String(value ?? '')
}

function nullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : asString(value)
}

function rowValue(row: Row, key: string): unknown {
  return row[key]
}

async function scalar(executor: SqlExecutor, sql: string, args: QueryValue[] = []): Promise<number> {
  const result = await executor.execute({ sql, args: args as InValue[] })
  return asNumber(result.rows[0]?.value)
}

async function tableExists(executor: SqlExecutor, tableName: string): Promise<boolean> {
  return (await scalar(
    executor,
    "SELECT COUNT(*) AS value FROM sqlite_master WHERE type = 'table' AND name = ?",
    [tableName],
  )) === 1
}

export function normalizeClassroomName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('vi')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export async function inspectLegacyManagement(client: Client) {
  const tableNames = [
    'learning_users',
    'teacher_profiles',
    'student_profiles',
    'classrooms',
    'classroom_students',
    'assignments',
    'assessment_sessions',
    'student_submissions',
    'student_lesson_progress',
  ]
  const counts: Record<string, number> = {}
  for (const tableName of tableNames) {
    counts[tableName] = await tableExists(client, tableName)
      ? await scalar(client, `SELECT COUNT(*) AS value FROM ${tableName}`)
      : 0
  }

  const conflictQueries: Record<string, string> = {
    studentWithoutProfile: `
      SELECT COUNT(*) AS value FROM learning_users u
      LEFT JOIN student_profiles p ON p.user_id = u.id
      WHERE u.role = 'student' AND p.user_id IS NULL`,
    invalidStudentTeacher: `
      SELECT COUNT(*) AS value FROM student_profiles p
      LEFT JOIN learning_users t ON t.id = p.teacher_id
      WHERE t.id IS NULL OR t.role <> 'teacher' OR t.status <> 'active'`,
    invalidClassroomOwner: `
      SELECT COUNT(*) AS value FROM classrooms c
      LEFT JOIN learning_users t ON t.id = c.teacher_id
      WHERE t.id IS NULL OR t.role <> 'teacher'`,
    studentAcrossTeachers: `
      SELECT COUNT(*) AS value FROM (
        SELECT cs.student_id
        FROM classroom_students cs
        JOIN classrooms c ON c.id = cs.classroom_id
        GROUP BY cs.student_id
        HAVING COUNT(DISTINCT c.teacher_id) > 1
      )`,
    orphanSubmission: `
      SELECT COUNT(*) AS value FROM student_submissions s
      LEFT JOIN learning_users u ON u.id = s.student_id
      WHERE u.id IS NULL OR u.role <> 'student'`,
    orphanProgress: `
      SELECT COUNT(*) AS value FROM student_lesson_progress p
      LEFT JOIN learning_users u ON u.id = p.student_id
      WHERE u.id IS NULL OR u.role <> 'student'`,
    duplicateTeacherCode: `
      SELECT COUNT(*) AS value FROM (
        SELECT teacher_code FROM teacher_profiles GROUP BY teacher_code HAVING COUNT(*) > 1
      )`,
    duplicateUsername: `
      SELECT COUNT(*) AS value FROM (
        SELECT username FROM learning_users GROUP BY username HAVING COUNT(*) > 1
      )`,
  }
  const conflicts: Record<string, number> = {}
  for (const [name, sql] of Object.entries(conflictQueries)) {
    conflicts[name] = await scalar(client, sql)
  }

  const migrationCount = await tableExists(client, '__drizzle_migrations')
    ? await scalar(client, 'SELECT COUNT(*) AS value FROM __drizzle_migrations')
    : 0
  const foreignKeysEnabled = asNumber((await client.execute('PRAGMA foreign_keys')).rows[0]?.foreign_keys) === 1

  return {
    generatedAt: new Date().toISOString(),
    schema: { migrationCount, foreignKeysEnabled },
    counts,
    conflicts,
    conflictTotal: Object.values(conflicts).reduce((sum, count) => sum + count, 0),
  }
}

interface Attribution {
  teacherId: string | null
  classroomId: string | null
  academicYearId: string | null
  source: 'legacy_inferred' | 'legacy_unknown'
}

function resolveAttribution(input: {
  studentId: string
  occurredAt: number
  assignmentId: string | null
  assignments: Map<string, { teacherId: string; classroomId: string; academicYearId: string | null }>
  memberships: Array<{
    studentId: string
    classroomId: string
    academicYearId: string
    teacherId: string
    joinedAt: number
    endedAt: number | null
  }>
  studentTeachers: Map<string, string>
}): Attribution {
  if (input.assignmentId) {
    const assignment = input.assignments.get(input.assignmentId)
    if (assignment) {
      return {
        teacherId: assignment.teacherId,
        classroomId: assignment.classroomId,
        academicYearId: assignment.academicYearId,
        source: 'legacy_inferred',
      }
    }
  }

  const eligibleMemberships = input.memberships.filter((membership) => (
    membership.studentId === input.studentId
    && membership.joinedAt <= input.occurredAt
    && (membership.endedAt === null || membership.endedAt >= input.occurredAt)
  ))
  if (eligibleMemberships.length === 1) {
    const membership = eligibleMemberships[0]!
    return {
      teacherId: membership.teacherId,
      classroomId: membership.classroomId,
      academicYearId: membership.academicYearId,
      source: 'legacy_inferred',
    }
  }

  const teacherId = input.studentTeachers.get(input.studentId) ?? null
  return { teacherId, classroomId: null, academicYearId: null, source: teacherId ? 'legacy_inferred' : 'legacy_unknown' }
}

export async function backfillManagementV2(client: Client, rawMapping: unknown) {
  const mapping = managementMappingSchema.parse(rawMapping)
  if (!(await tableExists(client, 'academic_years'))) {
    throw new Error('Migration 0016 must be applied before backfill')
  }

  const transaction = await client.transaction('write')
  const now = Math.floor(Date.now() / 1000)
  const summary = {
    academicYears: 0,
    classrooms: 0,
    ownershipPeriods: 0,
    memberships: 0,
    assignments: 0,
    assessmentSessions: 0,
    submissions: 0,
    progressEvents: 0,
    auditEvents: 0,
  }

  try {
    const operatorResult = mapping.operatorUserId
      ? await transaction.execute({
        sql: "SELECT id FROM learning_users WHERE id = ? AND role = 'admin' AND status = 'active' LIMIT 1",
        args: [mapping.operatorUserId],
      })
      : await transaction.execute("SELECT id FROM learning_users WHERE role = 'admin' AND status = 'active' ORDER BY created_at, id LIMIT 1")
    const operatorUserId = nullableString(operatorResult.rows[0]?.id)
    if (!operatorUserId) throw new Error('An active admin operator is required for migration attribution')

    const classroomRows = (await transaction.execute(`
      SELECT id, teacher_id, name, join_code, status, created_at
      FROM classrooms ORDER BY created_at, id
    `)).rows
    const unmappedClassroomIds = classroomRows
      .map((row) => asString(row.id))
      .filter((classroomId) => !mapping.classrooms[classroomId])
    if (unmappedClassroomIds.length > 0) {
      throw new Error(`Unresolved legacy classrooms: ${unmappedClassroomIds.join(', ')}`)
    }

    const teacherRows = (await transaction.execute(`
      SELECT u.id FROM learning_users u
      JOIN teacher_profiles p ON p.user_id = u.id
      WHERE u.role = 'teacher' AND u.status = 'active' AND p.code_status = 'active'
    `)).rows
    const activeTeacherIds = new Set(teacherRows.map((row) => asString(row.id)))
    for (const [studentId, teacherId] of Object.entries(mapping.studentTeacherOverrides)) {
      if (!activeTeacherIds.has(teacherId)) {
        throw new Error(`Student ${studentId} maps to a teacher who is not active: ${teacherId}`)
      }
      const updateResult = await transaction.execute({
        sql: 'UPDATE student_profiles SET teacher_id = ?, updated_at = ? WHERE user_id = ?',
        args: [teacherId, now, studentId],
      })
      if (updateResult.rowsAffected !== 1) {
        throw new Error(`Student teacher override references an unknown profile: ${studentId}`)
      }
    }

    const assignmentRows = (await transaction.execute(`
      SELECT id, classroom_id, teacher_id, shape_key, status, created_at
      FROM assignments ORDER BY created_at, id
    `)).rows
    const unresolvedAssignments = assignmentRows
      .map((row) => asString(row.id))
      .filter((assignmentId) => !mapping.assignmentRevisions[assignmentId])
    if (unresolvedAssignments.length > 0) {
      throw new Error(`Assignments require explicit lesson revision mapping: ${unresolvedAssignments.join(', ')}`)
    }

    for (const year of mapping.academicYears) {
      const yearId = `academic-year:${year.label}`
      await transaction.execute({
        sql: `INSERT INTO academic_years (
          id, label, start_at, end_at, status, registration_open, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(label) DO NOTHING`,
        args: [
          yearId, year.label, year.startAt, year.endAt, year.status,
          year.registrationOpen ? 1 : 0, operatorUserId, now, now,
        ],
      })
      summary.academicYears += 1
    }

    const yearIds = new Map(mapping.academicYears.map((year) => [year.label, `academic-year:${year.label}`]))
    const classroomDetails = new Map<string, {
      teacherId: string
      academicYearId: string
      targetStatus: 'planning' | 'active' | 'closed' | 'archived'
      createdAt: number
    }>()

    for (const row of classroomRows) {
      const classroomId = asString(row.id)
      const classroomMapping = mapping.classrooms[classroomId]!
      const academicYearId = yearIds.get(classroomMapping.academicYear)
      if (!academicYearId) throw new Error(`Academic year not found for classroom ${classroomId}`)
      const legacyTeacherId = asString(row.teacher_id)
      const teacherId = classroomMapping.teacherId ?? legacyTeacherId
      if (!activeTeacherIds.has(teacherId)) {
        throw new Error(`Classroom ${classroomId} requires an explicit active teacher mapping`)
      }
      const createdAt = asNumber(row.created_at)
      const oldStatus = asString(row.status)
      const isArchived = classroomMapping.targetStatus === 'archived'

      await transaction.execute({
        sql: `UPDATE classrooms SET
          teacher_id = ?, academic_year_id = ?, current_teacher_id = ?, normalized_name = ?, grade_level = ?,
          enrollment_open = ?, previous_status = ?, legacy_join_code = ?, created_by = ?,
          status = ?, updated_at = ?, archived_at = ?
        WHERE id = ?`,
        args: [
          teacherId,
          academicYearId,
          teacherId,
          normalizeClassroomName(asString(row.name)),
          classroomMapping.gradeLevel,
          classroomMapping.enrollmentOpen && classroomMapping.targetStatus === 'active' ? 1 : 0,
          isArchived ? oldStatus : null,
          nullableString(row.join_code),
          legacyTeacherId,
          classroomMapping.targetStatus,
          now,
          isArchived ? now : null,
          classroomId,
        ],
      })
      await transaction.execute({
        sql: `INSERT INTO classroom_teacher_assignments (
          id, classroom_id, teacher_id, started_at, ended_at, change_reason, changed_by
        ) VALUES (?, ?, ?, ?, ?, 'legacy_migration', ?)
        ON CONFLICT(id) DO NOTHING`,
        args: [
          `legacy-owner:${classroomId}`,
          classroomId,
          teacherId,
          createdAt,
          isArchived ? now : null,
          operatorUserId,
        ],
      })
      classroomDetails.set(classroomId, {
        teacherId,
        academicYearId,
        targetStatus: classroomMapping.targetStatus,
        createdAt,
      })
      summary.classrooms += 1
      summary.ownershipPeriods += 1
    }

    const studentTeacherRows = (await transaction.execute('SELECT user_id, teacher_id FROM student_profiles')).rows
    const studentTeachers = new Map(studentTeacherRows.map((row) => [asString(row.user_id), asString(row.teacher_id)]))
    const userStatusRows = (await transaction.execute('SELECT id, status FROM learning_users')).rows
    const userStatuses = new Map(userStatusRows.map((row) => [asString(row.id), asString(row.status)]))
    const legacyMembershipRows = (await transaction.execute(`
      SELECT id, classroom_id, student_id, created_at FROM classroom_students ORDER BY created_at, id
    `)).rows
    const activePrimaryKeys = new Set<string>()
    const attributionMemberships: Array<{
      studentId: string
      classroomId: string
      academicYearId: string
      teacherId: string
      joinedAt: number
      endedAt: number | null
    }> = []

    for (const row of legacyMembershipRows) {
      const legacyMembershipId = asString(row.id)
      const classroomId = asString(row.classroom_id)
      const studentId = asString(row.student_id)
      const classroomDetail = classroomDetails.get(classroomId)
      if (!classroomDetail) throw new Error(`Legacy membership references unresolved classroom ${classroomId}`)
      const canRemainActive = classroomDetail.targetStatus === 'active'
        && userStatuses.get(studentId) === 'active'
        && studentTeachers.get(studentId) === classroomDetail.teacherId
      const primaryKey = `${studentId}\u0000${classroomDetail.academicYearId}`
      if (canRemainActive && activePrimaryKeys.has(primaryKey)) {
        throw new Error(`Student ${studentId} has multiple active primary classrooms in ${classroomDetail.academicYearId}`)
      }
      if (canRemainActive) activePrimaryKeys.add(primaryKey)
      const joinedAt = asNumber(row.created_at)
      const endedAt = canRemainActive ? null : now

      await transaction.execute({
        sql: `INSERT INTO classroom_memberships (
          id, classroom_id, student_id, academic_year_id, is_primary, status, joined_at,
          ended_at, end_reason, membership_source, added_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, 'legacy_migration', ?, ?, ?)
        ON CONFLICT(id) DO NOTHING`,
        args: [
          `legacy-membership:${legacyMembershipId}`,
          classroomId,
          studentId,
          classroomDetail.academicYearId,
          canRemainActive ? 'active' : 'ended',
          joinedAt,
          endedAt,
          canRemainActive ? null : 'admin_correction',
          operatorUserId,
          joinedAt,
          now,
        ],
      })
      attributionMemberships.push({
        studentId,
        classroomId,
        academicYearId: classroomDetail.academicYearId,
        teacherId: classroomDetail.teacherId,
        joinedAt,
        endedAt,
      })
      summary.memberships += 1
    }

    const assignmentDetails = new Map<string, { teacherId: string; classroomId: string; academicYearId: string | null }>()
    for (const row of assignmentRows) {
      const assignmentId = asString(row.id)
      const revision = mapping.assignmentRevisions[assignmentId]!
      const classroomId = asString(row.classroom_id)
      const classroomDetail = classroomDetails.get(classroomId)
      if (!classroomDetail) throw new Error(`Assignment ${assignmentId} references unresolved classroom ${classroomId}`)
      const createdAt = asNumber(row.created_at)
      const status = asString(row.status)
      await transaction.execute({
        sql: `UPDATE assignments SET
          created_by = ?, lesson_key = ?, lesson_revision = ?, assessment_blueprint = ?,
          updated_at = ?, published_at = ?
        WHERE id = ?`,
        args: [
          asString(row.teacher_id), revision.lessonKey, revision.lessonRevision,
          revision.assessmentBlueprint, now, status === 'published' ? createdAt : null, assignmentId,
        ],
      })
      assignmentDetails.set(assignmentId, {
        teacherId: asString(row.teacher_id),
        classroomId,
        academicYearId: classroomDetail.academicYearId,
      })
      summary.assignments += 1
    }

    const sessionRows = (await transaction.execute(`
      SELECT id, student_id, assignment_id, created_at FROM assessment_sessions ORDER BY created_at, id
    `)).rows
    const sessionAttribution = new Map<string, Attribution>()
    for (const row of sessionRows) {
      const sessionId = asString(row.id)
      const attribution = resolveAttribution({
        studentId: asString(row.student_id),
        occurredAt: asNumber(row.created_at),
        assignmentId: nullableString(row.assignment_id),
        assignments: assignmentDetails,
        memberships: attributionMemberships,
        studentTeachers,
      })
      if (!attribution.teacherId) throw new Error(`Cannot resolve teacher attribution for assessment session ${sessionId}`)
      await transaction.execute({
        sql: `UPDATE assessment_sessions SET
          teacher_id_at_start = ?, classroom_id_at_start = ?, academic_year_id_at_start = ?, attribution_source = ?
        WHERE id = ?`,
        args: [
          attribution.teacherId, attribution.classroomId, attribution.academicYearId,
          attribution.source, sessionId,
        ],
      })
      sessionAttribution.set(sessionId, attribution)
      summary.assessmentSessions += 1
    }

    const submissionRows = (await transaction.execute(`
      SELECT id, student_id, assignment_id, assessment_session_id, created_at
      FROM student_submissions ORDER BY created_at, id
    `)).rows
    for (const row of submissionRows) {
      const submissionId = asString(row.id)
      const linkedSessionId = nullableString(row.assessment_session_id)
      const attribution = linkedSessionId && sessionAttribution.has(linkedSessionId)
        ? sessionAttribution.get(linkedSessionId)!
        : resolveAttribution({
          studentId: asString(row.student_id),
          occurredAt: asNumber(row.created_at),
          assignmentId: nullableString(row.assignment_id),
          assignments: assignmentDetails,
          memberships: attributionMemberships,
          studentTeachers,
        })
      if (!attribution.teacherId) throw new Error(`Cannot resolve teacher attribution for submission ${submissionId}`)
      await transaction.execute({
        sql: `UPDATE student_submissions SET
          teacher_id_at_submission = ?, classroom_id_at_submission = ?,
          academic_year_id_at_submission = ?, attribution_source = ?
        WHERE id = ?`,
        args: [
          attribution.teacherId, attribution.classroomId, attribution.academicYearId,
          attribution.source, submissionId,
        ],
      })
      summary.submissions += 1
    }

    const progressRows = (await transaction.execute(`
      SELECT id, student_id, lesson_key, assignment_id, last_activity_at
      FROM student_lesson_progress ORDER BY last_activity_at, id
    `)).rows
    for (const row of progressRows) {
      const progressId = asString(row.id)
      const attribution = resolveAttribution({
        studentId: asString(row.student_id),
        occurredAt: asNumber(row.last_activity_at),
        assignmentId: nullableString(row.assignment_id),
        assignments: assignmentDetails,
        memberships: attributionMemberships,
        studentTeachers,
      })
      if (!attribution.teacherId) throw new Error(`Cannot resolve teacher attribution for progress ${progressId}`)
      await transaction.execute({
        sql: `INSERT INTO learning_activity_events (
          id, student_id, event_type, lesson_key, assignment_id, teacher_id_at_event,
          classroom_id_at_event, academic_year_id_at_event, attribution_source, dedupe_key, occurred_at
        ) VALUES (?, ?, 'legacy_progress_snapshot', ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO NOTHING`,
        args: [
          `legacy-progress:${progressId}`,
          asString(row.student_id),
          asString(row.lesson_key),
          nullableString(row.assignment_id),
          attribution.teacherId,
          attribution.classroomId,
          attribution.academicYearId,
          attribution.source,
          `legacy-progress:${progressId}`,
          asNumber(row.last_activity_at),
        ],
      })
      summary.progressEvents += 1
    }

    const auditUpdate = await transaction.execute(`
      UPDATE admin_audit_events
      SET resource_type = CASE WHEN target_user_id IS NOT NULL THEN 'learning_user' ELSE 'system' END,
          resource_id = target_user_id
      WHERE resource_type IS NULL
    `)
    summary.auditEvents = auditUpdate.rowsAffected

    await transaction.commit()
    return { generatedAt: new Date().toISOString(), summary }
  } catch (error) {
    await transaction.rollback()
    throw error
  } finally {
    transaction.close()
  }
}

interface VerificationItem {
  id: 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7'
  passed: boolean
  violations: number
  note: string
}

export async function verifyManagementV2(client: Client) {
  const items: VerificationItem[] = []
  const addQuery = async (id: VerificationItem['id'], sql: string, note: string) => {
    const violations = await scalar(client, sql)
    items.push({ id, passed: violations === 0, violations, note })
  }

  await addQuery('V1', `
    SELECT COUNT(*) AS value FROM (
      SELECT student_id, academic_year_id
      FROM classroom_memberships
      WHERE status = 'active' AND is_primary = 1
      GROUP BY student_id, academic_year_id HAVING COUNT(*) > 1
    )`, 'Mỗi học sinh có tối đa một lớp chính active trong một năm học.')
  await addQuery('V2', `
    SELECT COUNT(*) AS value FROM classrooms c
    LEFT JOIN (
      SELECT classroom_id, COUNT(*) AS owner_count, MIN(teacher_id) AS teacher_id
      FROM classroom_teacher_assignments WHERE ended_at IS NULL GROUP BY classroom_id
    ) o ON o.classroom_id = c.id
    WHERE c.status IN ('active', 'closed')
      AND (COALESCE(o.owner_count, 0) <> 1 OR o.teacher_id <> c.current_teacher_id)`,
  'Lớp active/closed có đúng một owner period hiện tại và trùng current_teacher_id.')
  await addQuery('V3', `
    SELECT COUNT(*) AS value FROM classroom_memberships m
    JOIN classrooms c ON c.id = m.classroom_id
    JOIN student_profiles p ON p.user_id = m.student_id
    WHERE m.status = 'active' AND c.current_teacher_id <> p.teacher_id`,
  'Membership active phải cùng giáo viên với student profile.')
  await addQuery('V4', `
    SELECT COUNT(*) AS value FROM classroom_memberships m
    JOIN learning_users u ON u.id = m.student_id
    WHERE m.status = 'active' AND u.status <> 'active'`,
  'Học sinh archived không có membership active.')
  await addQuery('V5', `
    SELECT COUNT(*) AS value FROM student_submissions s
    WHERE s.teacher_id_at_submission IS NULL
      OR s.attribution_source IS NULL
      OR (s.assignment_id IS NOT NULL AND (
        s.classroom_id_at_submission IS NULL OR s.academic_year_id_at_submission IS NULL
      ))`,
  'Submission có teacher/source; assignment submission có đủ class và year attribution.')
  await addQuery('V6', `
    SELECT COUNT(*) AS value FROM admin_audit_events
    WHERE lower(metadata) LIKE '%password%'
       OR lower(metadata) LIKE '%token%'
       OR lower(metadata) LIKE '%answers%'
       OR lower(metadata) LIKE '%passwordhash%'`,
  'Audit metadata không chứa password, token hoặc answers.')

  const fixture = calculateLatestAttemptMetric({
    activeStudentIds: ['s1', 's2', 's3'],
    attempts: [
      { id: '1', studentId: 's1', unitKey: 'cube', score: 3, total: 10, createdAt: 1 },
      { id: '2', studentId: 's1', unitKey: 'cube', score: 9, total: 10, createdAt: 2 },
      { id: '3', studentId: 's1', unitKey: 'cylinder', score: 7, total: 10, createdAt: 3 },
      { id: '4', studentId: 's2', unitKey: 'cube', score: 10, total: 10, createdAt: 1 },
    ],
  })
  const metricPassed = fixture.classroomAverage10 === 9
    && fixture.coverage.numerator === 2
    && fixture.coverage.denominator === 3
  items.push({
    id: 'V7',
    passed: metricPassed,
    violations: metricPassed ? 0 : 1,
    note: 'Latest attempt, trọng số học sinh bằng nhau và coverage khớp fixture chính xác.',
  })

  const foreignKeyViolations = (await client.execute('PRAGMA foreign_key_check')).rows.length
  return {
    generatedAt: new Date().toISOString(),
    passed: items.every((item) => item.passed) && foreignKeyViolations === 0,
    foreignKeyViolations,
    items,
  }
}

export interface ManagementReconciliationItem {
  id: string
  passed: boolean
  violations: number
  note: string
  samples: Array<Record<string, string | number | null>>
}

function reconciliationValue(value: unknown): string | number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'bigint') return Number(value)
  if (typeof value === 'number' || typeof value === 'string') return value
  return String(value)
}

export async function reconcileManagementV2(client: Client) {
  const items: ManagementReconciliationItem[] = []
  const addCheck = async (id: string, query: string, note: string) => {
    const normalizedQuery = query.trim().replace(/;$/, '')
    const violations = await scalar(client, `SELECT COUNT(*) AS value FROM (${normalizedQuery}) AS reconciliation_gap`)
    const result = violations > 0
      ? await client.execute(`${normalizedQuery} LIMIT 20`)
      : { rows: [] as Row[] }
    items.push({
      id,
      passed: violations === 0,
      violations,
      note,
      samples: result.rows.map((row) => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [key, reconciliationValue(value)]),
      )),
    })
  }

  await addCheck('L1_OWNER_COLUMNS', `
    SELECT id AS classroom_id, teacher_id AS legacy_teacher_id, current_teacher_id
    FROM classrooms
    WHERE current_teacher_id IS NULL OR teacher_id <> current_teacher_id
  `, 'Legacy teacher_id và V2 current_teacher_id của lớp phải trùng nhau trong giai đoạn dual-write.')

  await addCheck('L2_LEGACY_MEMBERSHIP_MISSING_V2', `
    SELECT cs.classroom_id, cs.student_id
    FROM classroom_students cs
    JOIN classrooms c ON c.id = cs.classroom_id
    JOIN learning_users u ON u.id = cs.student_id
    LEFT JOIN classroom_memberships m
      ON m.classroom_id = cs.classroom_id
      AND m.student_id = cs.student_id
      AND m.status = 'active'
    WHERE c.status = 'active' AND u.status = 'active' AND m.id IS NULL
  `, 'Mỗi membership legacy đang hoạt động phải có đúng membership V2 active tương ứng.')

  await addCheck('L3_V2_MEMBERSHIP_MISSING_LEGACY', `
    SELECT m.classroom_id, m.student_id, m.id AS membership_id
    FROM classroom_memberships m
    LEFT JOIN classroom_students cs
      ON cs.classroom_id = m.classroom_id AND cs.student_id = m.student_id
    WHERE m.status = 'active' AND cs.id IS NULL
  `, 'Mỗi membership V2 active phải có membership legacy tương ứng trước read cutover.')

  await addCheck('L4_CURRENT_OWNER_PERIOD', `
    SELECT c.id AS classroom_id, c.current_teacher_id, COUNT(o.id) AS open_owner_count,
      MIN(o.teacher_id) AS open_owner_teacher_id
    FROM classrooms c
    LEFT JOIN classroom_teacher_assignments o
      ON o.classroom_id = c.id AND o.ended_at IS NULL
    WHERE c.status IN ('planning', 'active', 'closed')
    GROUP BY c.id, c.current_teacher_id
    HAVING COUNT(o.id) <> 1 OR MIN(o.teacher_id) <> c.current_teacher_id
  `, 'Lớp đang vận hành có đúng một owner period mở và trùng current_teacher_id.')

  await addCheck('L5_ARCHIVED_OWNER_PERIOD', `
    SELECT c.id AS classroom_id, o.id AS owner_assignment_id, o.teacher_id
    FROM classrooms c
    JOIN classroom_teacher_assignments o ON o.classroom_id = c.id AND o.ended_at IS NULL
    WHERE c.status = 'archived'
  `, 'Lớp archived không được còn owner period đang mở.')

  await addCheck('L6_STUDENT_TEACHER_SCOPE', `
    SELECT m.id AS membership_id, m.student_id, p.teacher_id AS profile_teacher_id,
      c.id AS classroom_id, c.current_teacher_id AS classroom_teacher_id
    FROM classroom_memberships m
    JOIN classrooms c ON c.id = m.classroom_id
    JOIN student_profiles p ON p.user_id = m.student_id
    WHERE m.status = 'active' AND p.teacher_id <> c.current_teacher_id
  `, 'Học sinh có membership active phải thuộc đúng giáo viên đang sở hữu lớp.')

  await addCheck('L7_MEMBERSHIP_YEAR', `
    SELECT m.id AS membership_id, m.academic_year_id AS membership_year_id,
      c.id AS classroom_id, c.academic_year_id AS classroom_year_id
    FROM classroom_memberships m
    JOIN classrooms c ON c.id = m.classroom_id
    WHERE m.academic_year_id <> c.academic_year_id OR c.academic_year_id IS NULL
  `, 'Năm học của membership phải trùng năm học của lớp.')

  await addCheck('L8_ACTIVE_MEMBERSHIP_LIFECYCLE', `
    SELECT m.id AS membership_id, m.student_id, u.status AS student_status,
      m.classroom_id, c.status AS classroom_status
    FROM classroom_memberships m
    JOIN learning_users u ON u.id = m.student_id
    JOIN classrooms c ON c.id = m.classroom_id
    WHERE m.status = 'active' AND (u.status <> 'active' OR c.status <> 'active')
  `, 'Membership active chỉ được tồn tại khi học sinh và lớp đều active.')

  await addCheck('L9_REQUIRED_CLASSROOM_FIELDS', `
    SELECT id AS classroom_id, academic_year_id, current_teacher_id, normalized_name,
      grade_level, created_by, status
    FROM classrooms
    WHERE status <> 'archived' AND (
      academic_year_id IS NULL OR current_teacher_id IS NULL OR normalized_name IS NULL
      OR grade_level NOT IN (7, 8, 9) OR created_by IS NULL
    )
  `, 'Lớp chưa archived phải có đủ year, owner, tên chuẩn hóa, khối và người tạo.')

  await addCheck('L10_ASSIGNMENT_OWNER', `
    SELECT a.id AS assignment_id, a.teacher_id AS legacy_teacher_id,
      c.id AS classroom_id, c.current_teacher_id
    FROM assignments a
    JOIN classrooms c ON c.id = a.classroom_id
    WHERE a.status <> 'archived' AND a.teacher_id <> c.current_teacher_id
  `, 'Assignment đang sử dụng phải trùng owner hiện tại của lớp trong giai đoạn dual-write.')

  await addCheck('L11_REGISTRATION_YEAR', `
    SELECT registration_open, COUNT(*) AS open_year_count
    FROM academic_years
    WHERE registration_open = 1
    GROUP BY registration_open
    HAVING COUNT(*) > 1
  `, 'Chỉ có tối đa một năm học được mở đăng ký.')

  const foreignKeyViolations = (await client.execute('PRAGMA foreign_key_check')).rows.length
  return {
    generatedAt: new Date().toISOString(),
    passed: items.every((item) => item.passed) && foreignKeyViolations === 0,
    foreignKeyViolations,
    totalViolations: items.reduce((sum, item) => sum + item.violations, 0) + foreignKeyViolations,
    items,
  }
}

export function databaseConfigFromEnv() {
  const url = process.env.TURSO_URL?.trim()
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim()
  if (!url) throw new Error('TURSO_URL is required')
  if (url.startsWith('libsql://') && !authToken) throw new Error('TURSO_AUTH_TOKEN is required for remote Turso')
  return { url, authToken }
}
