ALTER TABLE `admin_audit_events` ADD COLUMN `resource_type` text;
--> statement-breakpoint
ALTER TABLE `admin_audit_events` ADD COLUMN `resource_id` text;
--> statement-breakpoint
ALTER TABLE `admin_audit_events` ADD COLUMN `request_id` text;
--> statement-breakpoint
CREATE INDEX `admin_audit_resource_created_idx` ON `admin_audit_events` (`resource_type`,`resource_id`,`created_at`);
--> statement-breakpoint
CREATE INDEX `admin_audit_request_idx` ON `admin_audit_events` (`request_id`);
--> statement-breakpoint
CREATE TABLE `academic_years` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`start_at` integer NOT NULL,
	`end_at` integer NOT NULL,
	`status` text DEFAULT 'planning' NOT NULL,
	`registration_open` integer DEFAULT 0 NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`closed_at` integer,
	FOREIGN KEY (`created_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `academic_years_label_unique` ON `academic_years` (`label`);
--> statement-breakpoint
CREATE UNIQUE INDEX `academic_years_registration_open_unique` ON `academic_years` (`registration_open`) WHERE `registration_open` = 1;
--> statement-breakpoint
CREATE INDEX `academic_years_status_start_idx` ON `academic_years` (`status`,`start_at`);
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `academic_year_id` text REFERENCES `academic_years`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `current_teacher_id` text REFERENCES `learning_users`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `normalized_name` text;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `grade_level` integer;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `enrollment_open` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `previous_status` text;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `legacy_join_code` text;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `created_by` text REFERENCES `learning_users`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `updated_at` integer;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `closed_at` integer;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `archived_at` integer;
--> statement-breakpoint
CREATE INDEX `classrooms_academic_year_status_idx` ON `classrooms` (`academic_year_id`,`status`);
--> statement-breakpoint
CREATE INDEX `classrooms_current_teacher_status_idx` ON `classrooms` (`current_teacher_id`,`status`);
--> statement-breakpoint
CREATE INDEX `classrooms_registration_lookup_idx` ON `classrooms` (`academic_year_id`,`enrollment_open`,`status`);
--> statement-breakpoint
CREATE UNIQUE INDEX `classrooms_teacher_year_name_unique` ON `classrooms` (`current_teacher_id`,`academic_year_id`,`normalized_name`) WHERE `status` <> 'archived';
--> statement-breakpoint
CREATE TABLE `classroom_teacher_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom_id` text NOT NULL,
	`teacher_id` text NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`change_reason` text NOT NULL,
	`changed_by` text NOT NULL,
	FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`teacher_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`changed_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classroom_teacher_assignments_current_unique` ON `classroom_teacher_assignments` (`classroom_id`) WHERE `ended_at` IS NULL;
--> statement-breakpoint
CREATE INDEX `classroom_teacher_assignments_teacher_started_idx` ON `classroom_teacher_assignments` (`teacher_id`,`started_at`);
--> statement-breakpoint
CREATE TABLE `classroom_memberships` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom_id` text NOT NULL,
	`student_id` text NOT NULL,
	`academic_year_id` text NOT NULL,
	`is_primary` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`joined_at` integer NOT NULL,
	`ended_at` integer,
	`end_reason` text,
	`membership_source` text NOT NULL,
	`added_by` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`student_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`added_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classroom_memberships_primary_year_unique` ON `classroom_memberships` (`student_id`,`academic_year_id`) WHERE `status` = 'active' AND `is_primary` = 1;
--> statement-breakpoint
CREATE UNIQUE INDEX `classroom_memberships_active_class_student_unique` ON `classroom_memberships` (`classroom_id`,`student_id`) WHERE `status` = 'active';
--> statement-breakpoint
CREATE INDEX `classroom_memberships_classroom_status_idx` ON `classroom_memberships` (`classroom_id`,`status`);
--> statement-breakpoint
CREATE INDEX `classroom_memberships_student_joined_idx` ON `classroom_memberships` (`student_id`,`joined_at`);
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `created_by` text REFERENCES `learning_users`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `lesson_key` text;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `lesson_revision` integer;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `assessment_blueprint` text;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `updated_at` integer;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `published_at` integer;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `closed_at` integer;
--> statement-breakpoint
ALTER TABLE `assignments` ADD COLUMN `archived_at` integer;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `teacher_id_at_start` text REFERENCES `learning_users`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `classroom_id_at_start` text REFERENCES `classrooms`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `academic_year_id_at_start` text REFERENCES `academic_years`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `attribution_source` text;
--> statement-breakpoint
CREATE INDEX `assessment_sessions_attribution_idx` ON `assessment_sessions` (`academic_year_id_at_start`,`classroom_id_at_start`,`created_at`);
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `teacher_id_at_submission` text REFERENCES `learning_users`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `classroom_id_at_submission` text REFERENCES `classrooms`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `academic_year_id_at_submission` text REFERENCES `academic_years`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `attribution_source` text;
--> statement-breakpoint
CREATE INDEX `student_submissions_attribution_idx` ON `student_submissions` (`academic_year_id_at_submission`,`classroom_id_at_submission`,`created_at`);
--> statement-breakpoint
CREATE TABLE `learning_activity_events` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`event_type` text NOT NULL,
	`lesson_key` text,
	`step_id` text,
	`assignment_id` text,
	`assessment_session_id` text,
	`teacher_id_at_event` text,
	`classroom_id_at_event` text,
	`academic_year_id_at_event` text,
	`attribution_source` text NOT NULL,
	`dedupe_key` text,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assessment_session_id`) REFERENCES `assessment_sessions`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`teacher_id_at_event`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`classroom_id_at_event`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`academic_year_id_at_event`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `learning_activity_events_dedupe_unique` ON `learning_activity_events` (`dedupe_key`);
--> statement-breakpoint
CREATE INDEX `learning_activity_events_student_occurred_idx` ON `learning_activity_events` (`student_id`,`occurred_at`);
--> statement-breakpoint
CREATE INDEX `learning_activity_events_reporting_idx` ON `learning_activity_events` (`academic_year_id_at_event`,`classroom_id_at_event`,`occurred_at`);
--> statement-breakpoint
CREATE TABLE `classroom_reporting_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom_id` text NOT NULL,
	`academic_year_id` text NOT NULL,
	`teacher_id_at_close` text NOT NULL,
	`metric_version` integer NOT NULL,
	`active_member_count` integer NOT NULL,
	`learner_with_data_count` integer NOT NULL,
	`submission_count` integer NOT NULL,
	`student_average_sum` real NOT NULL,
	`student_average_count` integer NOT NULL,
	`score_distribution` text NOT NULL,
	`progress_sum` real NOT NULL,
	`progress_count` integer NOT NULL,
	`completion_count` integer NOT NULL,
	`generated_at` integer NOT NULL,
	FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`teacher_id_at_close`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classroom_reporting_snapshots_version_unique` ON `classroom_reporting_snapshots` (`classroom_id`,`academic_year_id`,`metric_version`);
--> statement-breakpoint
CREATE INDEX `classroom_reporting_snapshots_teacher_year_idx` ON `classroom_reporting_snapshots` (`teacher_id_at_close`,`academic_year_id`);
