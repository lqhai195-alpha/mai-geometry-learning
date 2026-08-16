import { sql } from 'drizzle-orm'
import { index, text, integer, real, sqliteTable, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const geometryCache = sqliteTable('geometry_cache', {
  hash: text('hash').primaryKey(),
  prompt: text('prompt').notNull(),
  spec: text('spec').notNull(),      // JSON string
  model: text('model').notNull(),    // JSON string
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
})

export type GeometryCacheRow = typeof geometryCache.$inferSelect
export type GeometryCacheInsert = typeof geometryCache.$inferInsert

export const geometryExamples = sqliteTable('geometry_examples', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  level: text('level').notNull(), // 'basic' | 'intermediate' | 'advanced'
  geometryJson: text('geometry_json'),  // nullable — null means not yet generated
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
})

export type GeometryExampleRow = typeof geometryExamples.$inferSelect
export type GeometryExampleInsert = typeof geometryExamples.$inferInsert

// ── Learning accounts, teacher-authored exercises, and student results ─────

export const learningUsers = sqliteTable('learning_users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  username: text('username').notNull().unique(),
  // Retained as an internal legacy-compatible identifier. Student UI and
  // authentication use username and never require an email address.
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull(), // 'admin' | 'teacher' | 'student'
  status: text('status').notNull().default('active'),
  passwordVersion: integer('password_version').notNull().default(1),
  mustChangePassword: integer('must_change_password').notNull().default(0),
  temporaryPasswordExpiresAt: integer('temporary_password_expires_at'),
  archivedAt: integer('archived_at'),
  archivedBy: text('archived_by'),
  archiveReason: text('archive_reason'),
  phoneNumber: text('phone_number'), // Optional: for SMS notifications
  parentEmail: text('parent_email'), // Optional: for parent notifications
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('learning_users_role_status_idx').on(table.role, table.status),
  index('learning_users_archived_at_idx').on(table.archivedAt),
])

export const adminAuditEvents = sqliteTable('admin_audit_events', {
  id: text('id').primaryKey(),
  actorId: text('actor_id').notNull(),
  targetUserId: text('target_user_id').references(() => learningUsers.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  metadata: text('metadata').notNull().default('{}'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('admin_audit_actor_created_idx').on(table.actorId, table.createdAt),
  index('admin_audit_target_created_idx').on(table.targetUserId, table.createdAt),
])

export const teacherProfiles = sqliteTable('teacher_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  teacherCode: text('teacher_code').notNull(),
  teacherTitle: text('teacher_title').notNull().default('unknown'),
  codeStatus: text('code_status').notNull().default('active'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('teacher_profiles_code_unique').on(table.teacherCode),
  index('teacher_profiles_status_idx').on(table.codeStatus),
])

export const studentProfiles = sqliteTable('student_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [index('student_profiles_teacher_idx').on(table.teacherId)])

export const securityRateLimits = sqliteTable('security_rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(0),
  resetAt: integer('reset_at').notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [index('security_rate_limits_reset_idx').on(table.resetAt)])

export const exerciseBank = sqliteTable('exercise_bank', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key').notNull(), // 'cube', 'rectangular_prism', etc.
  topic: text('topic').notNull(), // 'recognition' | 'objects' | 'formulas' | 'matching'
  questionType: text('question_type').notNull(), // 'choice' | 'blank' | 'matching'
  difficulty: text('difficulty').notNull(), // 'easy' | 'medium' | 'hard'
  prompt: text('prompt').notNull(),
  options: text('options'), // JSON string[] | null (for choice/matching)
  answer: text('answer').notNull(),
  explanation: text('explanation'), // Optional: detailed explanation
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
})

export const classrooms = sqliteTable('classrooms', {
  id: text('id').primaryKey(),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  joinCode: text('join_code').unique(),
  status: text('status').notNull().default('active'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [index('classrooms_teacher_idx').on(table.teacherId)])

export const classroomStudents = sqliteTable('classroom_students', {
  id: text('id').primaryKey(),
  classroomId: text('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'cascade' }),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('classroom_students_membership_unique').on(table.classroomId, table.studentId),
  index('classroom_students_student_idx').on(table.studentId),
])

export const assignments = sqliteTable('assignments', {
  id: text('id').primaryKey(),
  classroomId: text('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'cascade' }),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  shapeKey: text('shape_key').notNull(),
  instructions: text('instructions'),
  dueAt: integer('due_at'),
  status: text('status').notNull().default('published'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('assignments_classroom_status_idx').on(table.classroomId, table.status),
  index('assignments_teacher_created_idx').on(table.teacherId, table.createdAt),
])

export const studentLessonProgress = sqliteTable('student_lesson_progress', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  lessonKey: text('lesson_key').notNull(),
  // SQLite treats NULL values as distinct in unique indexes, so a stable
  // context key separates self-study from assignment-specific progress.
  contextKey: text('context_key').notNull(),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'cascade' }),
  lessonRevision: integer('lesson_revision').notNull(),
  currentStepId: text('current_step_id').notNull(),
  completedStepIds: text('completed_step_ids').notNull().default('[]'),
  status: text('status').notNull().default('in_progress'),
  percent: integer('percent').notNull().default(0),
  lastActivityAt: integer('last_activity_at').default(sql`(unixepoch())`).notNull(),
  completedAt: integer('completed_at'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('student_lesson_progress_context_unique').on(table.studentId, table.lessonKey, table.contextKey),
  index('student_lesson_progress_resume_idx').on(table.studentId, table.lastActivityAt),
  index('student_lesson_progress_assignment_idx').on(table.assignmentId),
])

export const teacherExercises = sqliteTable('teacher_exercises', {
  id: text('id').primaryKey(),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  shapeKey: text('shape_key').notNull(),
  title: text('title').notNull(),
  questionType: text('question_type').notNull(), // 'choice' | 'blank'
  prompt: text('prompt').notNull(),
  options: text('options'), // JSON string[] | null
  answer: text('answer').notNull(),
  topic: text('topic').notNull(), // recognition|objects|formulas|self|custom
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
})

export const assessmentSessions = sqliteTable('assessment_sessions', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  shapeKey: text('shape_key').notNull(),
  source: text('source').notNull(),
  blueprint: text('blueprint').notNull().default('standard'),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'set null' }),
  questionSnapshot: text('question_snapshot').notNull(),
  status: text('status').notNull().default('active'),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  submittedAt: integer('submitted_at'),
}, (table) => [
  index('assessment_sessions_student_status_idx').on(table.studentId, table.status),
  index('assessment_sessions_expires_idx').on(table.expiresAt),
])

export const studentSubmissions = sqliteTable('student_submissions', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  shapeKey: text('shape_key').notNull(),
  source: text('source').notNull(), // 'lesson_practice' | 'teacher_exercise' | 'remediation'
  exerciseId: text('exercise_id'),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'set null' }),
  // Nullable only for legacy rows created before assessment sessions existed.
  assessmentSessionId: text('assessment_session_id')
    .references(() => assessmentSessions.id, { onDelete: 'restrict' }),
  score: integer('score').notNull(),
  total: integer('total').notNull(),
  weakTopics: text('weak_topics').notNull(), // JSON string[]
  answers: text('answers').notNull(), // JSON payload
  selfAssessment: text('self_assessment'),
  remediationAttempts: integer('remediation_attempts').default(0), // Track how many times student practiced weak topics
  parentNotified: integer('parent_notified').default(0), // 0 = not sent, 1 = sent
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('student_submissions_assessment_session_unique').on(table.assessmentSessionId),
  index('student_submissions_student_created_idx').on(table.studentId, table.createdAt),
  index('student_submissions_shape_created_idx').on(table.shapeKey, table.createdAt),
])

export type LearningUserRow = typeof learningUsers.$inferSelect
export type AdminAuditEventRow = typeof adminAuditEvents.$inferSelect
export type TeacherProfileRow = typeof teacherProfiles.$inferSelect
export type StudentProfileRow = typeof studentProfiles.$inferSelect
export type SecurityRateLimitRow = typeof securityRateLimits.$inferSelect
export type ClassroomRow = typeof classrooms.$inferSelect
export type AssignmentRow = typeof assignments.$inferSelect
export type ExerciseBankRow = typeof exerciseBank.$inferSelect
export type ExerciseBankInsert = typeof exerciseBank.$inferInsert
export type TeacherExerciseRow = typeof teacherExercises.$inferSelect
export type AssessmentSessionRow = typeof assessmentSessions.$inferSelect
export type StudentSubmissionRow = typeof studentSubmissions.$inferSelect
export type StudentLessonProgressRow = typeof studentLessonProgress.$inferSelect

// ── Shape library (persisted geometry shapes) ──────────────────────────────
// 1 row per library shape + normalized related tables. Source of truth for the
// runtime shape library (replaces static shapes-data.ts, which becomes an
// offline fallback). All JSON columns hold stringified objects.

export const geometryShapes = sqliteTable('geometry_shapes', {
  shapeKey: text('shape_key').primaryKey(),
  nameVi: text('name_vi').notNull(),
  type: text('type').notNull(),   // 'polyhedron' | 'curved' | 'flat'
  level: text('level').notNull(), // 'cap2' | 'cap3'

  topoVertices: integer('topo_vertices').notNull().default(0),
  topoEdges: integer('topo_edges').notNull().default(0),
  topoFaces: integer('topo_faces').notNull().default(0),
  topoEuler: integer('topo_euler'), // nullable

  // JSON columns (stringified) for non-coordinate nested content
  fallbackSpec: text('fallback_spec').notNull(),          // FallbackSpec
  formulas: text('formulas').notNull(),                   // FormulaSet
  lessonContent: text('lesson_content'),                  // LessonContent | null
  objectDescriptions: text('object_descriptions'),        // ObjectDescriptions | null
  suggestedQuestions: text('suggested_questions').notNull(), // string[]

  // Visibility: 1 = shown in student library (default), 0 = hidden
  visible: integer('visible').notNull().default(1),

  // GeometryModel-level extras
  surfaceType: text('surface_type'),                      // nullable
  modelConstructionSteps: text('model_construction_steps').notNull(), // ConstructionStep[]

  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
})

export const geometryShapeVertices = sqliteTable('geometry_shape_vertices', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key')
    .notNull()
    .references(() => geometryShapes.shapeKey, { onDelete: 'cascade' }),
  vertexId: text('vertex_id').notNull(), // "A", "S"
  x: real('x').notNull(),
  y: real('y').notNull(),
  z: real('z').notNull(),
  label: text('label').notNull(),
})

export const geometryShapeEdges = sqliteTable('geometry_shape_edges', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key')
    .notNull()
    .references(() => geometryShapes.shapeKey, { onDelete: 'cascade' }),
  edgeId: text('edge_id').notNull(),
  fromVertex: text('from_vertex').notNull(),
  toVertex: text('to_vertex').notNull(),
  edgeType: text('edge_type').notNull(), // base|lateral|diagonal|axis|radius|special
  length: real('length'),
  paramKey: text('param_key'),
})

export const geometryShapeFaces = sqliteTable('geometry_shape_faces', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key')
    .notNull()
    .references(() => geometryShapes.shapeKey, { onDelete: 'cascade' }),
  faceId: text('face_id').notNull(),
  vertices: text('vertices').notNull(), // JSON string[]
  faceType: text('face_type').notNull(), // base|lateral|top|cross_section
  area: real('area'),
  normal: text('normal'), // JSON Vector3D | null
})

export const geometryShapeSpecialPoints = sqliteTable('geometry_shape_special_points', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key')
    .notNull()
    .references(() => geometryShapes.shapeKey, { onDelete: 'cascade' }),
  pointId: text('point_id').notNull(),
  x: real('x').notNull(),
  y: real('y').notNull(),
  z: real('z').notNull(),
  label: text('label').notNull(),
  description: text('description').notNull(),
  onEdge: text('on_edge'),
})

export const geometryShapeMeasurements = sqliteTable('geometry_shape_measurements', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key')
    .notNull()
    .references(() => geometryShapes.shapeKey, { onDelete: 'cascade' }),
  metricKey: text('metric_key').notNull(), // volume|surfaceArea|...
  value: real('value').notNull(),
  unit: text('unit'),
})

export const geometryShapeKeywords = sqliteTable('geometry_shape_keywords', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key')
    .notNull()
    .references(() => geometryShapes.shapeKey, { onDelete: 'cascade' }),
  keyword: text('keyword').notNull(),
})

export const geometryShapeExamples = sqliteTable('geometry_shape_examples', {
  id: text('id').primaryKey(), // = ExampleDef.id
  shapeKey: text('shape_key')
    .notNull()
    .references(() => geometryShapes.shapeKey, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  level: text('level').notNull(),  // 'basic'|'intermediate'|'advanced'
  grade: text('grade').notNull(),  // 'lop6'|'lop7'|'lop8'|'lop9'
  prompt: text('prompt').notNull(),
  params: text('params'),          // JSON Record<string,number> | null
  givenParams: text('given_params'), // JSON string[] | null
})

// Original snapshot — the ENTIRE library as ONE JSON blob in a single row.
// data = JSON.stringify(Record<shapeKey, ShapeRecord>). Lets the admin restore a
// shape to its baseline after a wrong edit/delete, and edit the whole blob.
export const geometryShapeOriginals = sqliteTable('geometry_shape_originals', {
  id: text('id').primaryKey(), // constant 'originals'
  data: text('data').notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
})

// key/value meta — holds 'shapes_version' for frontend cache freshness
export const geometryMeta = sqliteTable('geometry_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})

export type GeometryShapeRow = typeof geometryShapes.$inferSelect
export type GeometryShapeInsert = typeof geometryShapes.$inferInsert
export type GeometryShapeVertexRow = typeof geometryShapeVertices.$inferSelect
export type GeometryShapeEdgeRow = typeof geometryShapeEdges.$inferSelect
export type GeometryShapeFaceRow = typeof geometryShapeFaces.$inferSelect
export type GeometryShapeSpecialPointRow = typeof geometryShapeSpecialPoints.$inferSelect
export type GeometryShapeMeasurementRow = typeof geometryShapeMeasurements.$inferSelect
export type GeometryShapeKeywordRow = typeof geometryShapeKeywords.$inferSelect
export type GeometryShapeExampleRow = typeof geometryShapeExamples.$inferSelect
export type GeometryShapeOriginalRow = typeof geometryShapeOriginals.$inferSelect
