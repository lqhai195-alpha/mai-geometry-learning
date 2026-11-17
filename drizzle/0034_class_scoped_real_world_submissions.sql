ALTER TABLE `real_world_problem_submissions` ADD `classroom_id_at_submission` text REFERENCES `classrooms`(`id`);
--> statement-breakpoint
CREATE INDEX `real_world_problem_submissions_classroom_idx` ON `real_world_problem_submissions` (`classroom_id_at_submission`, `problem_id`);
--> statement-breakpoint
UPDATE `real_world_problem_submissions`
SET `classroom_id_at_submission` = (
  SELECT `assignments`.`classroom_id` FROM `assignments`
  WHERE `assignments`.`id` = `real_world_problem_submissions`.`assignment_id`
)
WHERE `assignment_id` IS NOT NULL;
--> statement-breakpoint
UPDATE `real_world_problem_submissions`
SET `classroom_id_at_submission` = (
  SELECT `classroom_memberships`.`classroom_id`
  FROM `classroom_memberships`
  WHERE `classroom_memberships`.`student_id` = `real_world_problem_submissions`.`student_id`
    AND `classroom_memberships`.`is_primary` = 1
    AND `classroom_memberships`.`joined_at` <= `real_world_problem_submissions`.`submitted_at`
    AND (`classroom_memberships`.`ended_at` IS NULL OR `classroom_memberships`.`ended_at` >= `real_world_problem_submissions`.`submitted_at`)
  LIMIT 1
)
WHERE `classroom_id_at_submission` IS NULL
  AND 1 = (
    SELECT count(*) FROM `classroom_memberships`
    WHERE `classroom_memberships`.`student_id` = `real_world_problem_submissions`.`student_id`
      AND `classroom_memberships`.`is_primary` = 1
      AND `classroom_memberships`.`joined_at` <= `real_world_problem_submissions`.`submitted_at`
      AND (`classroom_memberships`.`ended_at` IS NULL OR `classroom_memberships`.`ended_at` >= `real_world_problem_submissions`.`submitted_at`)
  );
