ALTER TABLE `learning_users` ADD COLUMN `archived_at` integer;
--> statement-breakpoint
ALTER TABLE `learning_users` ADD COLUMN `archived_by` text;
--> statement-breakpoint
ALTER TABLE `learning_users` ADD COLUMN `archive_reason` text;
--> statement-breakpoint
CREATE INDEX `learning_users_role_status_idx` ON `learning_users` (`role`,`status`);
--> statement-breakpoint
CREATE INDEX `learning_users_archived_at_idx` ON `learning_users` (`archived_at`);
