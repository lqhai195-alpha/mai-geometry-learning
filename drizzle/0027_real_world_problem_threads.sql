DROP INDEX `real_world_problems_teacher_lesson_unique`;
--> statement-breakpoint
ALTER TABLE `real_world_problems` ADD `template_key` text;
--> statement-breakpoint
ALTER TABLE `real_world_problems` ADD `sort_order` integer NOT NULL DEFAULT 100;
--> statement-breakpoint
CREATE UNIQUE INDEX `real_world_problems_teacher_lesson_template_unique` ON `real_world_problems` (`teacher_id`, `lesson_key`, `template_key`);
--> statement-breakpoint
CREATE INDEX `real_world_problems_teacher_lesson_order_idx` ON `real_world_problems` (`teacher_id`, `lesson_key`, `sort_order`);
--> statement-breakpoint
CREATE TABLE `real_world_problem_comments` (
  `id` text PRIMARY KEY NOT NULL,
  `submission_id` text NOT NULL REFERENCES `real_world_problem_submissions`(`id`) ON DELETE cascade,
  `author_id` text NOT NULL REFERENCES `learning_users`(`id`) ON DELETE restrict,
  `body` text NOT NULL,
  `created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `real_world_problem_comments_submission_created_idx` ON `real_world_problem_comments` (`submission_id`, `created_at`);
--> statement-breakpoint
DROP TRIGGER `real_world_problem_image_replaced`;
--> statement-breakpoint
CREATE TRIGGER `real_world_problem_image_replaced` AFTER UPDATE OF `image_object_key` ON `real_world_problems`
WHEN old.image_object_key <> new.image_object_key AND old.image_object_key NOT LIKE 'public:%'
BEGIN
  INSERT OR IGNORE INTO `object_storage_deletion_outbox` (`id`, `object_key`, `storage_kind`, `reason`, `subject_id`)
  VALUES (lower(hex(randomblob(16))), old.image_object_key, 'practical_media', 'real_world_problem_image_replaced', old.teacher_id);
END;
--> statement-breakpoint
DROP TRIGGER `real_world_problem_image_deleted`;
--> statement-breakpoint
CREATE TRIGGER `real_world_problem_image_deleted` AFTER DELETE ON `real_world_problems`
WHEN old.image_object_key NOT LIKE 'public:%'
BEGIN
  INSERT OR IGNORE INTO `object_storage_deletion_outbox` (`id`, `object_key`, `storage_kind`, `reason`, `subject_id`)
  VALUES (lower(hex(randomblob(16))), old.image_object_key, 'practical_media', 'real_world_problem_deleted', old.teacher_id);
END;
