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
  archivedUsername: text('archived_username'),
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
  resourceType: text('resource_type'),
  resourceId: text('resource_id'),
  requestId: text('request_id'),
  action: text('action').notNull(),
  metadata: text('metadata').notNull().default('{}'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('admin_audit_actor_created_idx').on(table.actorId, table.createdAt),
  index('admin_audit_target_created_idx').on(table.targetUserId, table.createdAt),
  index('admin_audit_resource_created_idx').on(table.resourceType, table.resourceId, table.createdAt),
  index('admin_audit_request_idx').on(table.requestId),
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

export const aiTutorConversations = sqliteTable('ai_tutor_conversations', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => learningUsers.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  lessonKey: text('lesson_key').notNull(),
  sectionId: text('section_id').notNull(),
  messagesJson: text('messages_json').notNull().default('[]'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, (table) => [index('ai_tutor_conversations_owner_updated_idx').on(table.ownerId, table.updatedAt)])

export const exerciseBank = sqliteTable('exercise_bank', {
  id: text('id').primaryKey(),
  shapeKey: text('shape_key').notNull(), // 'cube', 'rectangular_prism', etc.
  gradeLevel: integer('grade_level'),
  topic: text('topic').notNull(), // recognition|objects|formulas|matching|custom
  skillCode: text('skill_code'),
  subtopicCode: text('subtopic_code'),
  questionType: text('question_type').notNull(), // choice|choice_blank|blank|matching
  difficulty: text('difficulty').notNull(), // easy|medium|hard
  prompt: text('prompt').notNull(),
  options: text('options'),
  answer: text('answer').notNull(),
  correctOptionId: text('correct_option_id'),
  answerSpec: text('answer_spec'),
  explanation: text('explanation'),
  hint: text('hint'),
  assetSpec: text('asset_spec'),
  canonicalKey: text('canonical_key'),
  variantFamilyId: text('variant_family_id'),
  sourceKind: text('source_kind'),
  sourceFile: text('source_file'),
  sourcePage: integer('source_page'),
  sourceItemNo: text('source_item_no'),
  status: text('status').notNull().default('published'),
  editorialRevision: integer('editorial_revision').notNull().default(0),
  // Internal provenance marker for administrators and teachers only.
  isAiGenerated: integer('is_ai_generated').notNull().default(0),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('exercise_bank_canonical_key_unique').on(table.canonicalKey),
  index('exercise_bank_shape_status_idx').on(table.shapeKey, table.status),
  index('exercise_bank_taxonomy_idx').on(table.shapeKey, table.skillCode, table.subtopicCode, table.difficulty),
])

export const academicYears = sqliteTable('academic_years', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  startAt: integer('start_at').notNull(),
  endAt: integer('end_at').notNull(),
  status: text('status').notNull().default('planning'),
  registrationOpen: integer('registration_open').notNull().default(0),
  createdBy: text('created_by')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
  closedAt: integer('closed_at'),
}, (table) => [
  uniqueIndex('academic_years_label_unique').on(table.label),
  uniqueIndex('academic_years_registration_open_unique')
    .on(table.registrationOpen)
    .where(sql`${table.registrationOpen} = 1`),
  uniqueIndex('academic_years_active_unique')
    .on(table.status)
    .where(sql`${table.status} = 'active'`),
  index('academic_years_status_start_idx').on(table.status, table.startAt),
])

export const classrooms = sqliteTable('classrooms', {
  id: text('id').primaryKey(),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  joinCode: text('join_code').unique(),
  academicYearId: text('academic_year_id')
    .references(() => academicYears.id, { onDelete: 'restrict' }),
  currentTeacherId: text('current_teacher_id')
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  normalizedName: text('normalized_name'),
  gradeLevel: integer('grade_level'),
  status: text('status').notNull().default('active'),
  enrollmentOpen: integer('enrollment_open').notNull().default(0),
  previousStatus: text('previous_status'),
  legacyJoinCode: text('legacy_join_code'),
  createdBy: text('created_by')
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at'),
  closedAt: integer('closed_at'),
  archivedAt: integer('archived_at'),
}, (table) => [
  index('classrooms_teacher_idx').on(table.teacherId),
  index('classrooms_academic_year_status_idx').on(table.academicYearId, table.status),
  index('classrooms_current_teacher_status_idx').on(table.currentTeacherId, table.status),
  index('classrooms_registration_lookup_idx').on(table.academicYearId, table.enrollmentOpen, table.status),
  uniqueIndex('classrooms_teacher_year_name_unique')
    .on(table.currentTeacherId, table.academicYearId, table.normalizedName)
    .where(sql`${table.status} <> 'archived'`),
])

export const teacherInvites = sqliteTable('teacher_invites', {
  id: text('id').primaryKey(),
  tokenHash: text('token_hash').notNull(),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  classroomId: text('classroom_id')
    .references(() => classrooms.id, { onDelete: 'cascade' }),
  scope: text('scope').notNull().default('teacher'),
  status: text('status').notNull().default('active'),
  maxUses: integer('max_uses').notNull().default(50),
  useCount: integer('use_count').notNull().default(0),
  expiresAt: integer('expires_at').notNull(),
  lastUsedAt: integer('last_used_at'),
  createdBy: text('created_by')
    .references(() => learningUsers.id, { onDelete: 'set null' }),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  revokedAt: integer('revoked_at'),
}, (table) => [
  uniqueIndex('teacher_invites_token_hash_unique').on(table.tokenHash),
  index('teacher_invites_teacher_status_idx').on(table.teacherId, table.status, table.expiresAt),
  index('teacher_invites_classroom_status_idx').on(table.classroomId, table.status, table.expiresAt),
])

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

export const classroomTeacherAssignments = sqliteTable('classroom_teacher_assignments', {
  id: text('id').primaryKey(),
  classroomId: text('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'restrict' }),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  startedAt: integer('started_at').notNull(),
  endedAt: integer('ended_at'),
  changeReason: text('change_reason').notNull(),
  changedBy: text('changed_by')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
}, (table) => [
  uniqueIndex('classroom_teacher_assignments_current_unique')
    .on(table.classroomId)
    .where(sql`${table.endedAt} IS NULL`),
  index('classroom_teacher_assignments_teacher_started_idx').on(table.teacherId, table.startedAt),
])

export const classroomMemberships = sqliteTable('classroom_memberships', {
  id: text('id').primaryKey(),
  classroomId: text('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'restrict' }),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  academicYearId: text('academic_year_id')
    .notNull()
    .references(() => academicYears.id, { onDelete: 'restrict' }),
  isPrimary: integer('is_primary').notNull().default(1),
  status: text('status').notNull().default('active'),
  joinedAt: integer('joined_at').notNull(),
  endedAt: integer('ended_at'),
  endReason: text('end_reason'),
  membershipSource: text('membership_source').notNull(),
  addedBy: text('added_by').references(() => learningUsers.id, { onDelete: 'set null' }),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('classroom_memberships_primary_year_unique')
    .on(table.studentId, table.academicYearId)
    .where(sql`${table.status} = 'active' AND ${table.isPrimary} = 1`),
  uniqueIndex('classroom_memberships_active_class_student_unique')
    .on(table.classroomId, table.studentId)
    .where(sql`${table.status} = 'active'`),
  index('classroom_memberships_classroom_status_idx').on(table.classroomId, table.status),
  index('classroom_memberships_student_joined_idx').on(table.studentId, table.joinedAt),
])

export const assignments = sqliteTable('assignments', {
  id: text('id').primaryKey(),
  classroomId: text('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'cascade' }),
  teacherId: text('teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  createdBy: text('created_by').references(() => learningUsers.id, { onDelete: 'restrict' }),
  title: text('title').notNull(),
  shapeKey: text('shape_key').notNull(),
  lessonKey: text('lesson_key'),
  lessonRevision: integer('lesson_revision'),
  assignmentKind: text('assignment_kind').notNull().default('lesson'),
  practicalActivityVersionId: text('practical_activity_version_id'),
  submissionRequired: integer('submission_required').notNull().default(0),
  assessmentBlueprint: text('assessment_blueprint'),
  instructions: text('instructions'),
  dueAt: integer('due_at'),
  status: text('status').notNull().default('published'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at'),
  publishedAt: integer('published_at'),
  closedAt: integer('closed_at'),
  archivedAt: integer('archived_at'),
}, (table) => [
  index('assignments_classroom_status_idx').on(table.classroomId, table.status),
  index('assignments_teacher_created_idx').on(table.teacherId, table.createdAt),
])

// Published practical instructions are immutable snapshots. Submissions always
// point at the version that was visible when the student started the project.
export const practicalActivityVersions = sqliteTable('practical_activity_versions', {
  id: text('id').primaryKey(),
  lessonKey: text('lesson_key').notNull(),
  activityKey: text('activity_key').notNull(),
  version: integer('version').notNull(),
  title: text('title').notNull(),
  activityKind: text('activity_kind').notNull(),
  contentSnapshot: text('content_snapshot').notNull(),
  rubricSnapshot: text('rubric_snapshot').notNull(),
  provenanceSnapshot: text('provenance_snapshot').notNull().default('{}'),
  status: text('status').notNull().default('published'),
  publishedAt: integer('published_at').notNull(),
  retiredAt: integer('retired_at'),
}, (table) => [
  uniqueIndex('practical_activity_versions_number_unique').on(table.lessonKey, table.activityKey, table.version),
  index('practical_activity_versions_lesson_status_idx').on(table.lessonKey, table.status),
])

export const practicalSubmissions = sqliteTable('practical_submissions', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  activityVersionId: text('activity_version_id')
    .notNull()
    .references(() => practicalActivityVersions.id, { onDelete: 'restrict' }),
  contextKey: text('context_key').notNull(),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'set null' }),
  teacherIdAtSubmission: text('teacher_id_at_submission').references(() => learningUsers.id, { onDelete: 'restrict' }),
  classroomIdAtSubmission: text('classroom_id_at_submission').references(() => classrooms.id, { onDelete: 'restrict' }),
  academicYearIdAtSubmission: text('academic_year_id_at_submission').references(() => academicYears.id, { onDelete: 'restrict' }),
  attributionSource: text('attribution_source').notNull(),
  status: text('status').notNull().default('uploading'),
  latestAttemptId: text('latest_attempt_id'),
  latestAttemptNumber: integer('latest_attempt_number').notNull().default(0),
  lastTeacherActionAt: integer('last_teacher_action_at'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('practical_submissions_feed_idx').on(table.studentId, table.activityVersionId, table.contextKey, table.createdAt),
  index('practical_submissions_management_idx').on(table.teacherIdAtSubmission, table.classroomIdAtSubmission, table.status, table.updatedAt),
])

export const practicalSubmissionAttempts = sqliteTable('practical_submission_attempts', {
  id: text('id').primaryKey(),
  submissionId: text('submission_id')
    .notNull()
    .references(() => practicalSubmissions.id, { onDelete: 'cascade' }),
  attemptNumber: integer('attempt_number').notNull(),
  activityVersionId: text('activity_version_id')
    .notNull()
    .references(() => practicalActivityVersions.id, { onDelete: 'restrict' }),
  checklistSnapshot: text('checklist_snapshot').notNull().default('{}'),
  studentNote: text('student_note'),
  status: text('status').notNull().default('uploading'),
  submittedAt: integer('submitted_at'),
  teacherViewedAt: integer('teacher_viewed_at'),
  redoRequestedAt: integer('redo_requested_at'),
  prunedAt: integer('pruned_at'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('practical_submission_attempts_number_unique').on(table.submissionId, table.attemptNumber),
  index('practical_submission_attempts_submission_created_idx').on(table.submissionId, table.createdAt),
])

export const practicalSubmissionAssets = sqliteTable('practical_submission_assets', {
  id: text('id').primaryKey(),
  attemptId: text('attempt_id')
    .notNull()
    .references(() => practicalSubmissionAttempts.id, { onDelete: 'cascade' }),
  assetKind: text('asset_kind').notNull(),
  objectKey: text('object_key').notNull(),
  originalFileName: text('original_file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  byteSize: integer('byte_size').notNull(),
  checksum: text('checksum'),
  width: integer('width'),
  height: integer('height'),
  durationSeconds: real('duration_seconds'),
  uploadStatus: text('upload_status').notNull().default('pending'),
  deletionStatus: text('deletion_status').notNull().default('retained'),
  uploadedAt: integer('uploaded_at'),
  deletedAt: integer('deleted_at'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('practical_submission_assets_object_key_unique').on(table.objectKey),
  index('practical_submission_assets_attempt_status_idx').on(table.attemptId, table.uploadStatus),
  index('practical_submission_assets_deletion_idx').on(table.deletionStatus, table.updatedAt),
])

// This queue intentionally has no foreign key to a student or submission. It
// must survive account cascades long enough to delete the corresponding object.
export const objectStorageDeletionOutbox = sqliteTable('object_storage_deletion_outbox', {
  id: text('id').primaryKey(),
  objectKey: text('object_key').notNull(),
  storageKind: text('storage_kind').notNull().default('practical_media'),
  reason: text('reason').notNull(),
  subjectId: text('subject_id'),
  status: text('status').notNull().default('pending'),
  attempts: integer('attempts').notNull().default(0),
  nextAttemptAt: integer('next_attempt_at').notNull().default(0),
  lastErrorCode: text('last_error_code'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
  deletedAt: integer('deleted_at'),
}, (table) => [
  uniqueIndex('object_storage_deletion_outbox_key_unique').on(table.storageKind, table.objectKey),
  index('object_storage_deletion_outbox_pending_idx').on(table.status, table.nextAttemptAt, table.createdAt),
])

export const practicalComments = sqliteTable('practical_comments', {
  id: text('id').primaryKey(),
  submissionId: text('submission_id')
    .notNull()
    .references(() => practicalSubmissions.id, { onDelete: 'cascade' }),
  attemptId: text('attempt_id')
    .notNull()
    .references(() => practicalSubmissionAttempts.id, { onDelete: 'cascade' }),
  authorId: text('author_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  commentKind: text('comment_kind').notNull().default('feedback'),
  body: text('body').notNull(),
  mediaObjectKey: text('media_object_key'),
  mediaKind: text('media_kind'),
  mediaMimeType: text('media_mime_type'),
  mediaFileName: text('media_file_name'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('practical_comments_submission_created_idx').on(table.submissionId, table.createdAt),
])

export const practicalModerationEvents = sqliteTable('practical_moderation_events', {
  id: text('id').primaryKey(),
  submissionId: text('submission_id')
    .notNull()
    .references(() => practicalSubmissions.id, { onDelete: 'cascade' }),
  attemptId: text('attempt_id').references(() => practicalSubmissionAttempts.id, { onDelete: 'set null' }),
  actorId: text('actor_id').references(() => learningUsers.id, { onDelete: 'set null' }),
  eventType: text('event_type').notNull(),
  metadata: text('metadata').notNull().default('{}'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('practical_moderation_events_submission_created_idx').on(table.submissionId, table.createdAt),
])

export const assessmentDefinitions = sqliteTable('assessment_definitions', {
  id: text('id').primaryKey(),
  ownerTeacherId: text('owner_teacher_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  createdBy: text('created_by')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  title: text('title').notNull(),
  instructions: text('instructions'),
  gradeLevel: integer('grade_level').notNull(),
  status: text('status').notNull().default('draft'),
  currentVersionId: text('current_version_id'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
  archivedAt: integer('archived_at'),
}, (table) => [
  index('assessment_definitions_owner_status_idx').on(table.ownerTeacherId, table.status),
])

export const assessmentDefinitionVersions = sqliteTable('assessment_definition_versions', {
  id: text('id').primaryKey(),
  definitionId: text('definition_id')
    .notNull()
    .references(() => assessmentDefinitions.id, { onDelete: 'restrict' }),
  version: integer('version').notNull(),
  blueprintVersion: text('blueprint_version').notNull(),
  shapeKey: text('shape_key').notNull(),
  shapeKeys: text('shape_keys'),
  difficulty: text('difficulty').notNull().default('medium'),
  questionSnapshot: text('question_snapshot').notNull(),
  questionCount: integer('question_count').notNull(),
  checksum: text('checksum').notNull(),
  publishedBy: text('published_by')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  publishedAt: integer('published_at').notNull(),
}, (table) => [
  uniqueIndex('assessment_definition_versions_number_unique').on(table.definitionId, table.version),
  index('assessment_definition_versions_shape_idx').on(table.shapeKey, table.publishedAt),
])

export const classroomExams = sqliteTable('classroom_exams', {
  id: text('id').primaryKey(),
  classroomId: text('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'restrict' }),
  definitionVersionId: text('definition_version_id')
    .notNull()
    .references(() => assessmentDefinitionVersions.id, { onDelete: 'restrict' }),
  createdBy: text('created_by')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  openAt: integer('open_at').notNull(),
  closeAt: integer('close_at').notNull(),
  durationSeconds: integer('duration_seconds').notNull(),
  attemptLimit: integer('attempt_limit').notNull().default(1),
  resultReleaseMode: text('result_release_mode').notNull().default('manual_after_close'),
  resultDetailLevel: text('result_detail_level').notNull().default('full_review'),
  deliveryMode: text('delivery_mode').notNull().default('same_set'),
  status: text('status').notNull().default('scheduled'),
  rosterFrozenAt: integer('roster_frozen_at'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
  closedAt: integer('closed_at'),
  resultsPublishedAt: integer('results_published_at'),
  archivedAt: integer('archived_at'),
}, (table) => [
  index('classroom_exams_classroom_status_idx').on(table.classroomId, table.status, table.openAt),
  index('classroom_exams_window_idx').on(table.openAt, table.closeAt),
])

export const classroomExamParticipants = sqliteTable('classroom_exam_participants', {
  id: text('id').primaryKey(),
  classroomExamId: text('classroom_exam_id')
    .notNull()
    .references(() => classroomExams.id, { onDelete: 'restrict' }),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  membershipId: text('membership_id')
    .references(() => classroomMemberships.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('eligible'),
  addedBy: text('added_by').references(() => learningUsers.id, { onDelete: 'set null' }),
  addedAt: integer('added_at').default(sql`(unixepoch())`).notNull(),
  statusReason: text('status_reason'),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('classroom_exam_participants_student_unique').on(table.classroomExamId, table.studentId),
  index('classroom_exam_participants_student_status_idx').on(table.studentId, table.status),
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
  gradeLevel: integer('grade_level'),
  difficulty: text('difficulty').notNull().default('medium'),
  practiceTopicCode: text('practice_topic_code'),
  title: text('title').notNull(),
  questionType: text('question_type').notNull(), // 'choice' | 'blank'
  prompt: text('prompt').notNull(),
  options: text('options'), // JSON string[] | null
  answer: text('answer').notNull(),
  explanation: text('explanation'),
  hint: text('hint'),
  topic: text('topic').notNull(), // recognition|objects|formulas|self|custom
  status: text('status').notNull().default('published'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').notNull().default(0),
})

export const questionEditorialEntries = sqliteTable('question_editorial_entries', {
  id: text('id').primaryKey(),
  scope: text('scope').notNull(), // shared | personal
  targetId: text('target_id'),
  authorId: text('author_id').notNull().references(() => learningUsers.id, { onDelete: 'restrict' }),
  payloadJson: text('payload_json').notNull(),
  state: text('state').notNull(), // draft | suggested | published | rejected | archived | restored
  version: integer('version'),
  reviewedBy: text('reviewed_by').references(() => learningUsers.id, { onDelete: 'set null' }),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('question_editorial_entries_target_idx').on(table.scope, table.targetId, table.createdAt),
  index('question_editorial_entries_author_idx').on(table.authorId, table.state),
  index('question_editorial_entries_state_idx').on(table.state, table.createdAt),
])

export const realWorldProblems = sqliteTable('real_world_problems', {
  id: text('id').primaryKey(),
  teacherId: text('teacher_id').notNull().references(() => learningUsers.id, { onDelete: 'cascade' }),
  targetClassroomIds: text('target_classroom_ids'),
  lessonKey: text('lesson_key').notNull(),
  templateKey: text('template_key'),
  sortOrder: integer('sort_order').notNull().default(100),
  prompt: text('prompt').notNull(),
  imageObjectKey: text('image_object_key').notNull(),
  imageMimeType: text('image_mime_type').notNull(),
  imageFileName: text('image_file_name').notNull(),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
  deletedAt: integer('deleted_at'),
}, (table) => [
  uniqueIndex('real_world_problems_teacher_lesson_template_unique').on(table.teacherId, table.lessonKey, table.templateKey),
  index('real_world_problems_teacher_lesson_order_idx').on(table.teacherId, table.lessonKey, table.sortOrder),
])

export const realWorldProblemSubmissions = sqliteTable('real_world_problem_submissions', {
  id: text('id').primaryKey(),
  problemId: text('problem_id').notNull().references(() => realWorldProblems.id, { onDelete: 'cascade' }),
  studentId: text('student_id').notNull().references(() => learningUsers.id, { onDelete: 'cascade' }),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'set null' }),
  classroomIdAtSubmission: text('classroom_id_at_submission').references(() => classrooms.id, { onDelete: 'restrict' }),
  answerText: text('answer_text'),
  fileObjectKey: text('file_object_key'),
  fileMimeType: text('file_mime_type'),
  fileFileName: text('file_file_name'),
  fileByteSize: integer('file_byte_size'),
  createdAtMs: integer('created_at_ms').notNull().default(0),
  submittedAt: integer('submitted_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('real_world_problem_submissions_student_problem_idx').on(table.studentId, table.problemId),
  index('real_world_problem_submissions_problem_submitted_idx').on(table.problemId, table.submittedAt),
  index('real_world_problem_submissions_problem_created_idx').on(table.problemId, table.createdAtMs),
  index('real_world_problem_submissions_classroom_idx').on(table.classroomIdAtSubmission, table.problemId),
])

export const realWorldProblemComments = sqliteTable('real_world_problem_comments', {
  id: text('id').primaryKey(),
  submissionId: text('submission_id').notNull().references(() => realWorldProblemSubmissions.id, { onDelete: 'cascade' }),
  authorId: text('author_id').notNull().references(() => learningUsers.id, { onDelete: 'restrict' }),
  body: text('body').notNull(),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  index('real_world_problem_comments_submission_created_idx').on(table.submissionId, table.createdAt),
])

export const assessmentSessions = sqliteTable('assessment_sessions', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  shapeKey: text('shape_key').notNull(),
  source: text('source').notNull(),
  blueprint: text('blueprint').notNull().default('standard'),
  assessmentUnitKey: text('assessment_unit_key'),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'set null' }),
  exerciseId: text('exercise_id').references(() => teacherExercises.id, { onDelete: 'set null' }),
  definitionVersionId: text('definition_version_id').references(() => assessmentDefinitionVersions.id, { onDelete: 'restrict' }),
  classroomExamId: text('classroom_exam_id').references(() => classroomExams.id, { onDelete: 'restrict' }),
  teacherIdAtStart: text('teacher_id_at_start').references(() => learningUsers.id, { onDelete: 'restrict' }),
  classroomIdAtStart: text('classroom_id_at_start').references(() => classrooms.id, { onDelete: 'restrict' }),
  academicYearIdAtStart: text('academic_year_id_at_start').references(() => academicYears.id, { onDelete: 'restrict' }),
  attributionSource: text('attribution_source'),
  questionSnapshot: text('question_snapshot').notNull(),
  status: text('status').notNull().default('active'),
  startedAt: integer('started_at'),
  deadlineAt: integer('deadline_at'),
  attemptNumber: integer('attempt_number').notNull().default(1),
  idempotencyKey: text('idempotency_key'),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  submittedAt: integer('submitted_at'),
}, (table) => [
  index('assessment_sessions_student_status_idx').on(table.studentId, table.status),
  index('assessment_sessions_exercise_student_idx').on(table.exerciseId, table.studentId),
  index('assessment_sessions_expires_idx').on(table.expiresAt),
  index('assessment_sessions_attribution_idx').on(table.academicYearIdAtStart, table.classroomIdAtStart, table.createdAt),
  index('assessment_sessions_exam_student_idx').on(table.classroomExamId, table.studentId, table.status),
  uniqueIndex('assessment_sessions_idempotency_unique').on(table.idempotencyKey),
])

export const assessmentSessionDrafts = sqliteTable('assessment_session_drafts', {
  sessionId: text('session_id')
    .primaryKey()
    .references(() => assessmentSessions.id, { onDelete: 'cascade' }),
  answers: text('answers').notNull().default('{}'),
  currentQuestionId: text('current_question_id'),
  answeredCount: integer('answered_count').notNull().default(0),
  revision: integer('revision').notNull().default(0),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
})

export const studentSubmissions = sqliteTable('student_submissions', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  shapeKey: text('shape_key').notNull(),
  source: text('source').notNull(), // 'lesson_practice' | 'teacher_exercise' | 'remediation'
  assessmentUnitKey: text('assessment_unit_key'),
  exerciseId: text('exercise_id'),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'set null' }),
  definitionVersionId: text('definition_version_id').references(() => assessmentDefinitionVersions.id, { onDelete: 'restrict' }),
  classroomExamId: text('classroom_exam_id').references(() => classroomExams.id, { onDelete: 'restrict' }),
  // Nullable only for legacy rows created before assessment sessions existed.
  assessmentSessionId: text('assessment_session_id')
    .references(() => assessmentSessions.id, { onDelete: 'restrict' }),
  teacherIdAtSubmission: text('teacher_id_at_submission').references(() => learningUsers.id, { onDelete: 'restrict' }),
  classroomIdAtSubmission: text('classroom_id_at_submission').references(() => classrooms.id, { onDelete: 'restrict' }),
  academicYearIdAtSubmission: text('academic_year_id_at_submission').references(() => academicYears.id, { onDelete: 'restrict' }),
  attributionSource: text('attribution_source'),
  score: integer('score').notNull(),
  total: integer('total').notNull(),
  weakTopics: text('weak_topics').notNull(), // JSON string[]
  answers: text('answers').notNull(), // JSON payload
  selfAssessment: text('self_assessment'),
  submissionReason: text('submission_reason').notNull().default('manual'),
  resultReleaseState: text('result_release_state').notNull().default('full_review'),
  remediationAttempts: integer('remediation_attempts').default(0), // Track how many times student practiced weak topics
  parentNotified: integer('parent_notified').default(0), // 0 = not sent, 1 = sent
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
}, (table) => [
  uniqueIndex('student_submissions_assessment_session_unique').on(table.assessmentSessionId),
  index('student_submissions_student_created_idx').on(table.studentId, table.createdAt),
  index('student_submissions_shape_created_idx').on(table.shapeKey, table.createdAt),
  index('student_submissions_attribution_idx').on(table.academicYearIdAtSubmission, table.classroomIdAtSubmission, table.createdAt),
  index('student_submissions_unit_created_idx').on(table.assessmentUnitKey, table.createdAt),
  index('student_submissions_exam_student_idx').on(table.classroomExamId, table.studentId, table.createdAt),
])

export const parentNotificationDeliveries = sqliteTable('parent_notification_deliveries', {
  id: text('id').primaryKey(),
  submissionId: text('submission_id')
    .notNull()
    .references(() => studentSubmissions.id, { onDelete: 'cascade' }),
  channel: text('channel').notNull(),
  provider: text('provider').notNull(),
  status: text('status').notNull(),
  attempts: integer('attempts').notNull().default(0),
  nextAttemptAt: integer('next_attempt_at').notNull().default(0),
  providerMessageId: text('provider_message_id'),
  lastErrorCode: text('last_error_code'),
  createdAt: integer('created_at').default(sql`(unixepoch())`).notNull(),
  updatedAt: integer('updated_at').default(sql`(unixepoch())`).notNull(),
  sentAt: integer('sent_at'),
}, (table) => [
  uniqueIndex('parent_notification_deliveries_submission_unique').on(table.submissionId),
  index('parent_notification_deliveries_pending_idx').on(table.status, table.nextAttemptAt, table.createdAt),
])

export const learningActivityEvents = sqliteTable('learning_activity_events', {
  id: text('id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(),
  lessonKey: text('lesson_key'),
  stepId: text('step_id'),
  assignmentId: text('assignment_id').references(() => assignments.id, { onDelete: 'set null' }),
  assessmentSessionId: text('assessment_session_id').references(() => assessmentSessions.id, { onDelete: 'set null' }),
  teacherIdAtEvent: text('teacher_id_at_event').references(() => learningUsers.id, { onDelete: 'restrict' }),
  classroomIdAtEvent: text('classroom_id_at_event').references(() => classrooms.id, { onDelete: 'restrict' }),
  academicYearIdAtEvent: text('academic_year_id_at_event').references(() => academicYears.id, { onDelete: 'restrict' }),
  attributionSource: text('attribution_source').notNull(),
  dedupeKey: text('dedupe_key'),
  occurredAt: integer('occurred_at').notNull(),
}, (table) => [
  uniqueIndex('learning_activity_events_dedupe_unique').on(table.dedupeKey),
  index('learning_activity_events_student_occurred_idx').on(table.studentId, table.occurredAt),
  index('learning_activity_events_reporting_idx').on(table.academicYearIdAtEvent, table.classroomIdAtEvent, table.occurredAt),
])

export const classroomReportingSnapshots = sqliteTable('classroom_reporting_snapshots', {
  id: text('id').primaryKey(),
  classroomId: text('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'restrict' }),
  academicYearId: text('academic_year_id')
    .notNull()
    .references(() => academicYears.id, { onDelete: 'restrict' }),
  teacherIdAtClose: text('teacher_id_at_close')
    .notNull()
    .references(() => learningUsers.id, { onDelete: 'restrict' }),
  metricVersion: integer('metric_version').notNull(),
  activeMemberCount: integer('active_member_count').notNull(),
  learnerWithDataCount: integer('learner_with_data_count').notNull(),
  submissionCount: integer('submission_count').notNull(),
  studentAverageSum: real('student_average_sum').notNull(),
  studentAverageCount: integer('student_average_count').notNull(),
  scoreDistribution: text('score_distribution').notNull(),
  progressSum: real('progress_sum').notNull(),
  progressCount: integer('progress_count').notNull(),
  completionCount: integer('completion_count').notNull(),
  generatedAt: integer('generated_at').notNull(),
}, (table) => [
  uniqueIndex('classroom_reporting_snapshots_version_unique')
    .on(table.classroomId, table.academicYearId, table.metricVersion),
  index('classroom_reporting_snapshots_teacher_year_idx').on(table.teacherIdAtClose, table.academicYearId),
])

export type LearningUserRow = typeof learningUsers.$inferSelect
export type AdminAuditEventRow = typeof adminAuditEvents.$inferSelect
export type TeacherProfileRow = typeof teacherProfiles.$inferSelect
export type TeacherInviteRow = typeof teacherInvites.$inferSelect
export type StudentProfileRow = typeof studentProfiles.$inferSelect
export type SecurityRateLimitRow = typeof securityRateLimits.$inferSelect
export type ClassroomRow = typeof classrooms.$inferSelect
export type AcademicYearRow = typeof academicYears.$inferSelect
export type ClassroomTeacherAssignmentRow = typeof classroomTeacherAssignments.$inferSelect
export type ClassroomMembershipRow = typeof classroomMemberships.$inferSelect
export type AssignmentRow = typeof assignments.$inferSelect
export type PracticalActivityVersionRow = typeof practicalActivityVersions.$inferSelect
export type PracticalSubmissionRow = typeof practicalSubmissions.$inferSelect
export type PracticalSubmissionAttemptRow = typeof practicalSubmissionAttempts.$inferSelect
export type PracticalSubmissionAssetRow = typeof practicalSubmissionAssets.$inferSelect
export type ObjectStorageDeletionOutboxRow = typeof objectStorageDeletionOutbox.$inferSelect
export type PracticalCommentRow = typeof practicalComments.$inferSelect
export type PracticalModerationEventRow = typeof practicalModerationEvents.$inferSelect
export type AssessmentDefinitionRow = typeof assessmentDefinitions.$inferSelect
export type ParentNotificationDeliveryRow = typeof parentNotificationDeliveries.$inferSelect
export type AssessmentDefinitionVersionRow = typeof assessmentDefinitionVersions.$inferSelect
export type ClassroomExamRow = typeof classroomExams.$inferSelect
export type ClassroomExamParticipantRow = typeof classroomExamParticipants.$inferSelect
export type ExerciseBankRow = typeof exerciseBank.$inferSelect
export type ExerciseBankInsert = typeof exerciseBank.$inferInsert
export type TeacherExerciseRow = typeof teacherExercises.$inferSelect
export type AssessmentSessionRow = typeof assessmentSessions.$inferSelect
export type AssessmentSessionDraftRow = typeof assessmentSessionDrafts.$inferSelect
export type StudentSubmissionRow = typeof studentSubmissions.$inferSelect
export type StudentLessonProgressRow = typeof studentLessonProgress.$inferSelect
export type LearningActivityEventRow = typeof learningActivityEvents.$inferSelect
export type ClassroomReportingSnapshotRow = typeof classroomReportingSnapshots.$inferSelect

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
