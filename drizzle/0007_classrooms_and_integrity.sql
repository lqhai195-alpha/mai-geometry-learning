CREATE TABLE `classrooms` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`teacher_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `classrooms_teacher_idx` ON `classrooms` (`teacher_id`);
--> statement-breakpoint
CREATE TABLE `classroom_students` (
	`id` text PRIMARY KEY NOT NULL,
	`classroom_id` text NOT NULL,
	`student_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classroom_students_membership_unique` ON `classroom_students` (`classroom_id`,`student_id`);
--> statement-breakpoint
CREATE INDEX `classroom_students_student_idx` ON `classroom_students` (`student_id`);
--> statement-breakpoint
CREATE INDEX `student_submissions_student_created_idx` ON `student_submissions` (`student_id`,`created_at`);
--> statement-breakpoint
CREATE INDEX `student_submissions_shape_created_idx` ON `student_submissions` (`shape_key`,`created_at`);
