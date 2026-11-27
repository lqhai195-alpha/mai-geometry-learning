ALTER TABLE `teacher_exercises` ADD `grade_level` integer;
--> statement-breakpoint
ALTER TABLE `teacher_exercises` ADD `difficulty` text NOT NULL DEFAULT 'medium';
--> statement-breakpoint
ALTER TABLE `teacher_exercises` ADD `practice_topic_code` text;
