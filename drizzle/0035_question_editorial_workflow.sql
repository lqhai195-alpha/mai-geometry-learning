ALTER TABLE `exercise_bank` ADD `editorial_revision` integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `teacher_exercises` ADD `explanation` text;
--> statement-breakpoint
ALTER TABLE `teacher_exercises` ADD `hint` text;
--> statement-breakpoint
ALTER TABLE `teacher_exercises` ADD `status` text NOT NULL DEFAULT 'published';
--> statement-breakpoint
ALTER TABLE `teacher_exercises` ADD `updated_at` integer NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE `question_editorial_entries` (
  `id` text PRIMARY KEY NOT NULL,
  `scope` text NOT NULL,
  `target_id` text,
  `author_id` text NOT NULL REFERENCES `learning_users`(`id`) ON DELETE RESTRICT,
  `payload_json` text NOT NULL,
  `state` text NOT NULL,
  `version` integer,
  `reviewed_by` text REFERENCES `learning_users`(`id`) ON DELETE SET NULL,
  `created_at` integer NOT NULL DEFAULT (unixepoch()),
  `updated_at` integer NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX `question_editorial_entries_target_idx` ON `question_editorial_entries` (`scope`, `target_id`, `created_at`);
--> statement-breakpoint
CREATE INDEX `question_editorial_entries_author_idx` ON `question_editorial_entries` (`author_id`, `state`);
--> statement-breakpoint
CREATE INDEX `question_editorial_entries_state_idx` ON `question_editorial_entries` (`state`, `created_at`);
