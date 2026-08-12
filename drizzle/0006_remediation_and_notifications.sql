-- Add phoneNumber and parentEmail to learning_users
ALTER TABLE `learning_users` ADD COLUMN `phone_number` text;
--> statement-breakpoint
ALTER TABLE `learning_users` ADD COLUMN `parent_email` text;
--> statement-breakpoint

-- Create exercise_bank table for remediation exercises
CREATE TABLE `exercise_bank` (
	`id` text PRIMARY KEY NOT NULL,
	`shape_key` text NOT NULL,
	`topic` text NOT NULL,
	`question_type` text NOT NULL,
	`difficulty` text NOT NULL,
	`prompt` text NOT NULL,
	`options` text,
	`answer` text NOT NULL,
	`explanation` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint

-- Add remediationAttempts and parentNotified to student_submissions
ALTER TABLE `student_submissions` ADD COLUMN `remediation_attempts` integer DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `parent_notified` integer DEFAULT 0;
