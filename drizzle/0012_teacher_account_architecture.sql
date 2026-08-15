CREATE TABLE `teacher_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`teacher_code` text NOT NULL,
	`code_status` text DEFAULT 'active' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_profiles_code_unique` ON `teacher_profiles` (`teacher_code`);
--> statement-breakpoint
CREATE INDEX `teacher_profiles_status_idx` ON `teacher_profiles` (`code_status`);
--> statement-breakpoint
CREATE TABLE `student_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`teacher_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `student_profiles_teacher_idx` ON `student_profiles` (`teacher_id`);
--> statement-breakpoint
INSERT INTO `teacher_profiles` (`user_id`, `teacher_code`)
SELECT `id`, 'T' || upper(substr(replace(replace(replace(`id`, '-', ''), '0', '2'), '1', '3'), 1, 11))
FROM `learning_users`
WHERE `role` = 'teacher';
--> statement-breakpoint
INSERT INTO `student_profiles` (`user_id`, `teacher_id`)
SELECT `classroom_students`.`student_id`, min(`classrooms`.`teacher_id`)
FROM `classroom_students`
INNER JOIN `classrooms` ON `classrooms`.`id` = `classroom_students`.`classroom_id`
INNER JOIN `learning_users` ON `learning_users`.`id` = `classroom_students`.`student_id`
WHERE `learning_users`.`role` = 'student'
GROUP BY `classroom_students`.`student_id`
HAVING count(DISTINCT `classrooms`.`teacher_id`) = 1;
