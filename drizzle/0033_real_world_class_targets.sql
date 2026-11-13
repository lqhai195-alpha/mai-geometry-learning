ALTER TABLE `real_world_problems` ADD `target_classroom_ids` text;
--> statement-breakpoint
UPDATE `real_world_problems`
SET `target_classroom_ids` = (
  SELECT json_group_array(`classrooms`.`id`)
  FROM `classrooms`
  WHERE `classrooms`.`current_teacher_id` = `real_world_problems`.`teacher_id`
    AND `classrooms`.`status` = 'active'
)
WHERE EXISTS (
  SELECT 1 FROM `classrooms`
  WHERE `classrooms`.`current_teacher_id` = `real_world_problems`.`teacher_id`
    AND `classrooms`.`status` = 'active'
);
--> statement-breakpoint
UPDATE `learning_users`
SET `temporary_password_expires_at` = `created_at` + 30 * 24 * 60 * 60
WHERE `role` = 'student' AND `status` = 'active' AND `must_change_password` = 1
  AND `temporary_password_expires_at` IS NOT NULL
  AND `temporary_password_expires_at` < `created_at` + 30 * 24 * 60 * 60;
