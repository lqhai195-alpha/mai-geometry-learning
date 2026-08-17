CREATE TABLE `assessment_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_teacher_id` text NOT NULL,
	`created_by` text NOT NULL,
	`title` text NOT NULL,
	`instructions` text,
	`grade_level` integer NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`current_version_id` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`archived_at` integer,
	FOREIGN KEY (`owner_teacher_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `assessment_definitions_owner_status_idx` ON `assessment_definitions` (`owner_teacher_id`,`status`);
--> statement-breakpoint
CREATE TABLE `assessment_definition_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`definition_id` text NOT NULL,
	`version` integer NOT NULL,
	`blueprint_version` text NOT NULL,
	`shape_key` text NOT NULL,
	`question_snapshot` text NOT NULL,
	`question_count` integer NOT NULL,
	`checksum` text NOT NULL,
	`published_by` text NOT NULL,
	`published_at` integer NOT NULL,
	FOREIGN KEY (`definition_id`) REFERENCES `assessment_definitions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`published_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assessment_definition_versions_number_unique` ON `assessment_definition_versions` (`definition_id`,`version`);
--> statement-breakpoint
CREATE INDEX `assessment_definition_versions_shape_idx` ON `assessment_definition_versions` (`shape_key`,`published_at`);
--> statement-breakpoint
CREATE TABLE `classroom_exams` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom_id` text NOT NULL,
	`definition_version_id` text NOT NULL,
	`created_by` text NOT NULL,
	`open_at` integer NOT NULL,
	`close_at` integer NOT NULL,
	`duration_seconds` integer NOT NULL,
	`attempt_limit` integer DEFAULT 1 NOT NULL,
	`result_release_mode` text DEFAULT 'manual_after_close' NOT NULL,
	`result_detail_level` text DEFAULT 'full_review' NOT NULL,
	`delivery_mode` text DEFAULT 'same_set' NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`roster_frozen_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`closed_at` integer,
	`results_published_at` integer,
	`archived_at` integer,
	FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`definition_version_id`) REFERENCES `assessment_definition_versions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `classroom_exams_classroom_status_idx` ON `classroom_exams` (`classroom_id`,`status`,`open_at`);
--> statement-breakpoint
CREATE INDEX `classroom_exams_window_idx` ON `classroom_exams` (`open_at`,`close_at`);
--> statement-breakpoint
CREATE TABLE `classroom_exam_participants` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom_exam_id` text NOT NULL,
	`student_id` text NOT NULL,
	`membership_id` text,
	`status` text DEFAULT 'eligible' NOT NULL,
	`added_by` text,
	`added_at` integer DEFAULT (unixepoch()) NOT NULL,
	`status_reason` text,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`classroom_exam_id`) REFERENCES `classroom_exams`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`student_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`membership_id`) REFERENCES `classroom_memberships`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`added_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classroom_exam_participants_student_unique` ON `classroom_exam_participants` (`classroom_exam_id`,`student_id`);
--> statement-breakpoint
CREATE INDEX `classroom_exam_participants_student_status_idx` ON `classroom_exam_participants` (`student_id`,`status`);
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `assessment_unit_key` text;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `definition_version_id` text REFERENCES `assessment_definition_versions`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `classroom_exam_id` text REFERENCES `classroom_exams`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `started_at` integer;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `deadline_at` integer;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `attempt_number` integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE `assessment_sessions` ADD COLUMN `idempotency_key` text;
--> statement-breakpoint
CREATE INDEX `assessment_sessions_exam_student_idx` ON `assessment_sessions` (`classroom_exam_id`,`student_id`,`status`);
--> statement-breakpoint
CREATE UNIQUE INDEX `assessment_sessions_idempotency_unique` ON `assessment_sessions` (`idempotency_key`);
--> statement-breakpoint
CREATE TABLE `assessment_session_drafts` (
	`session_id` text PRIMARY KEY NOT NULL,
	`answers` text DEFAULT '{}' NOT NULL,
	`current_question_id` text,
	`answered_count` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `assessment_sessions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `assessment_unit_key` text;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `definition_version_id` text REFERENCES `assessment_definition_versions`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `classroom_exam_id` text REFERENCES `classroom_exams`(`id`) ON DELETE restrict;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `submission_reason` text DEFAULT 'manual' NOT NULL;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `result_release_state` text DEFAULT 'full_review' NOT NULL;
--> statement-breakpoint
CREATE INDEX `student_submissions_unit_created_idx` ON `student_submissions` (`assessment_unit_key`,`created_at`);
--> statement-breakpoint
CREATE INDEX `student_submissions_exam_student_idx` ON `student_submissions` (`classroom_exam_id`,`student_id`,`created_at`);
