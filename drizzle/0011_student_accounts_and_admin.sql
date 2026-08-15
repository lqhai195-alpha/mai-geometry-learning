ALTER TABLE `learning_users` ADD COLUMN `username` text;
--> statement-breakpoint
UPDATE `learning_users`
SET `username` = lower(COALESCE(NULLIF(`email`, ''), 'legacy-' || substr(`id`, 1, 8)))
WHERE `username` IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX `learning_users_username_unique` ON `learning_users` (`username`);
--> statement-breakpoint
ALTER TABLE `learning_users` ADD COLUMN `status` text DEFAULT 'active' NOT NULL;
--> statement-breakpoint
ALTER TABLE `learning_users` ADD COLUMN `password_version` integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE `learning_users` ADD COLUMN `must_change_password` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `learning_users` ADD COLUMN `temporary_password_expires_at` integer;
--> statement-breakpoint
ALTER TABLE `classrooms` ADD COLUMN `join_code` text;
--> statement-breakpoint
CREATE UNIQUE INDEX `classrooms_join_code_unique` ON `classrooms` (`join_code`);
--> statement-breakpoint
CREATE TABLE `admin_audit_events` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`target_user_id` text,
	`action` text NOT NULL,
	`metadata` text DEFAULT '{}' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`target_user_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `admin_audit_actor_created_idx` ON `admin_audit_events` (`actor_id`,`created_at`);
--> statement-breakpoint
CREATE INDEX `admin_audit_target_created_idx` ON `admin_audit_events` (`target_user_id`,`created_at`);
