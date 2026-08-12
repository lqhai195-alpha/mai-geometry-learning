CREATE TABLE `assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom_id` text NOT NULL,
	`teacher_id` text NOT NULL,
	`title` text NOT NULL,
	`shape_key` text NOT NULL,
	`instructions` text,
	`due_at` integer,
	`status` text DEFAULT 'published' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`teacher_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `assignments_classroom_status_idx` ON `assignments` (`classroom_id`,`status`);
--> statement-breakpoint
CREATE INDEX `assignments_teacher_created_idx` ON `assignments` (`teacher_id`,`created_at`);
--> statement-breakpoint
ALTER TABLE `student_submissions` ADD COLUMN `assignment_id` text REFERENCES assignments(id) ON DELETE set null;
