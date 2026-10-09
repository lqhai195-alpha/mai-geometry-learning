CREATE TRIGGER `real_world_problem_image_replaced` AFTER UPDATE OF `image_object_key` ON `real_world_problems`
WHEN old.image_object_key <> new.image_object_key
BEGIN
  INSERT OR IGNORE INTO `object_storage_deletion_outbox` (`id`, `object_key`, `storage_kind`, `reason`, `subject_id`)
  VALUES (lower(hex(randomblob(16))), old.image_object_key, 'practical_media', 'real_world_problem_image_replaced', old.teacher_id);
END;
--> statement-breakpoint
CREATE TRIGGER `real_world_problem_image_deleted` AFTER DELETE ON `real_world_problems`
BEGIN
  INSERT OR IGNORE INTO `object_storage_deletion_outbox` (`id`, `object_key`, `storage_kind`, `reason`, `subject_id`)
  VALUES (lower(hex(randomblob(16))), old.image_object_key, 'practical_media', 'real_world_problem_deleted', old.teacher_id);
END;
--> statement-breakpoint
CREATE TRIGGER `real_world_answer_file_replaced` AFTER UPDATE OF `file_object_key` ON `real_world_problem_submissions`
WHEN old.file_object_key IS NOT NULL AND (new.file_object_key IS NULL OR old.file_object_key <> new.file_object_key)
BEGIN
  INSERT OR IGNORE INTO `object_storage_deletion_outbox` (`id`, `object_key`, `storage_kind`, `reason`, `subject_id`)
  VALUES (lower(hex(randomblob(16))), old.file_object_key, 'practical_media', 'real_world_answer_file_replaced', old.student_id);
END;
--> statement-breakpoint
CREATE TRIGGER `real_world_answer_file_deleted` AFTER DELETE ON `real_world_problem_submissions`
WHEN old.file_object_key IS NOT NULL
BEGIN
  INSERT OR IGNORE INTO `object_storage_deletion_outbox` (`id`, `object_key`, `storage_kind`, `reason`, `subject_id`)
  VALUES (lower(hex(randomblob(16))), old.file_object_key, 'practical_media', 'real_world_answer_file_deleted', old.student_id);
END;
