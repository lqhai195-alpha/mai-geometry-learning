ALTER TABLE `learning_users` ADD COLUMN `archived_username` text;
--> statement-breakpoint
UPDATE `learning_users`
SET `archived_username` = `username`,
    `username` = 'archived-' || `id`,
    `email` = 'archived-' || `id` || '@student.local.invalid'
WHERE `role` = 'student' AND `status` = 'archived';
