ALTER TABLE `teacher_profiles` ADD `teacher_title` text DEFAULT 'unknown' NOT NULL;
--> statement-breakpoint
UPDATE `teacher_profiles`
SET `teacher_title` = 'thay'
WHERE `user_id` IN (
	SELECT `id` FROM `learning_users` WHERE lower(`name`) LIKE 'thầy %'
);
--> statement-breakpoint
UPDATE `teacher_profiles`
SET `teacher_title` = 'co'
WHERE `user_id` IN (
	SELECT `id` FROM `learning_users` WHERE lower(`name`) LIKE 'cô %'
);
--> statement-breakpoint
UPDATE `teacher_profiles` SET `teacher_code` = 'legacy-' || `teacher_code`;
--> statement-breakpoint
WITH `ranked_teachers` AS (
	SELECT
		`user_id`,
		printf('%04d', 999 + row_number() OVER (ORDER BY `created_at`, `user_id`)) AS `next_code`
	FROM `teacher_profiles`
)
UPDATE `teacher_profiles`
SET `teacher_code` = (
	SELECT `next_code`
	FROM `ranked_teachers`
	WHERE `ranked_teachers`.`user_id` = `teacher_profiles`.`user_id`
);
