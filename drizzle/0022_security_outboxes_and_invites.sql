CREATE TABLE `teacher_invites` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`teacher_id` text NOT NULL,
	`classroom_id` text,
	`scope` text DEFAULT 'teacher' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`max_uses` integer DEFAULT 50 NOT NULL,
	`use_count` integer DEFAULT 0 NOT NULL,
	`expires_at` integer NOT NULL,
	`last_used_at` integer,
	`created_by` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`revoked_at` integer,
	FOREIGN KEY (`teacher_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_invites_token_hash_unique` ON `teacher_invites` (`token_hash`);
--> statement-breakpoint
CREATE INDEX `teacher_invites_teacher_status_idx` ON `teacher_invites` (`teacher_id`,`status`,`expires_at`);
--> statement-breakpoint
CREATE INDEX `teacher_invites_classroom_status_idx` ON `teacher_invites` (`classroom_id`,`status`,`expires_at`);
--> statement-breakpoint
CREATE TABLE `object_storage_deletion_outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`object_key` text NOT NULL,
	`storage_kind` text DEFAULT 'practical_media' NOT NULL,
	`reason` text NOT NULL,
	`subject_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` integer DEFAULT 0 NOT NULL,
	`last_error_code` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`deleted_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `object_storage_deletion_outbox_key_unique` ON `object_storage_deletion_outbox` (`storage_kind`,`object_key`);
--> statement-breakpoint
CREATE INDEX `object_storage_deletion_outbox_pending_idx` ON `object_storage_deletion_outbox` (`status`,`next_attempt_at`,`created_at`);
--> statement-breakpoint
CREATE TABLE `parent_notification_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`channel` text NOT NULL,
	`provider` text NOT NULL,
	`status` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` integer DEFAULT 0 NOT NULL,
	`provider_message_id` text,
	`last_error_code` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`sent_at` integer,
	FOREIGN KEY (`submission_id`) REFERENCES `student_submissions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `parent_notification_deliveries_submission_unique` ON `parent_notification_deliveries` (`submission_id`);
--> statement-breakpoint
CREATE INDEX `parent_notification_deliveries_pending_idx` ON `parent_notification_deliveries` (`status`,`next_attempt_at`,`created_at`);
--> statement-breakpoint
INSERT INTO `parent_notification_deliveries` (
	`id`, `submission_id`, `channel`, `provider`, `status`, `attempts`, `next_attempt_at`, `last_error_code`, `created_at`, `updated_at`
)
SELECT lower(hex(randomblob(16))), `id`, 'unknown', 'legacy', 'not_configured', 0, 0, 'legacy_status_unknown', `created_at`, unixepoch()
FROM `student_submissions`
WHERE `source` = 'lesson_practice';
