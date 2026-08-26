ALTER TABLE `assessment_sessions` ADD `exercise_id` text REFERENCES `teacher_exercises`(`id`) ON DELETE set null;
--> statement-breakpoint
CREATE INDEX `assessment_sessions_exercise_student_idx` ON `assessment_sessions` (`exercise_id`,`student_id`);
