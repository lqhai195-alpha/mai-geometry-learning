DROP INDEX `real_world_problem_submissions_student_problem_unique`;
--> statement-breakpoint
ALTER TABLE `real_world_problem_submissions` ADD `created_at_ms` integer NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE `real_world_problem_submissions` SET `created_at_ms` = `submitted_at` * 1000;
--> statement-breakpoint
CREATE INDEX `real_world_problem_submissions_student_problem_idx` ON `real_world_problem_submissions` (`student_id`, `problem_id`);
--> statement-breakpoint
CREATE INDEX `real_world_problem_submissions_problem_created_idx` ON `real_world_problem_submissions` (`problem_id`, `created_at_ms`);
