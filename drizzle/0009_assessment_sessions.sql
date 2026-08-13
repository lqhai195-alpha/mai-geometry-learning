CREATE TABLE IF NOT EXISTS `assessment_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`shape_key` text NOT NULL,
	`source` text NOT NULL,
	`blueprint` text DEFAULT 'standard' NOT NULL,
	`assignment_id` text,
	`question_snapshot` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`submitted_at` integer,
	FOREIGN KEY (`student_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `assessment_sessions_student_status_idx` ON `assessment_sessions` (`student_id`,`status`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `assessment_sessions_expires_idx` ON `assessment_sessions` (`expires_at`);
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD `assessment_session_id` text REFERENCES assessment_sessions(id);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `student_submissions_assessment_session_unique` ON `student_submissions` (`assessment_session_id`);
