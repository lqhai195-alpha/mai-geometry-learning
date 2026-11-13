CREATE TABLE `ai_tutor_conversations` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL REFERENCES `learning_users`(`id`) ON DELETE cascade,
  `title` text NOT NULL,
  `lesson_key` text NOT NULL,
  `section_id` text NOT NULL,
  `messages_json` text NOT NULL DEFAULT '[]',
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_tutor_conversations_owner_updated_idx` ON `ai_tutor_conversations` (`owner_id`, `updated_at`);
