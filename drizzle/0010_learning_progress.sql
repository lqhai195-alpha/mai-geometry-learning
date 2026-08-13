CREATE TABLE IF NOT EXISTS `student_lesson_progress` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`lesson_key` text NOT NULL,
	`context_key` text NOT NULL,
	`assignment_id` text,
	`lesson_revision` integer NOT NULL,
	`current_step_id` text NOT NULL,
	`completed_step_ids` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`percent` integer DEFAULT 0 NOT NULL,
	`last_activity_at` integer DEFAULT (unixepoch()) NOT NULL,
	`completed_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `student_lesson_progress_context_unique` ON `student_lesson_progress` (`student_id`,`lesson_key`,`context_key`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `student_lesson_progress_resume_idx` ON `student_lesson_progress` (`student_id`,`last_activity_at`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `student_lesson_progress_assignment_idx` ON `student_lesson_progress` (`assignment_id`);
