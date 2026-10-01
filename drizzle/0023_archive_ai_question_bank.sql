-- AI-generated questions are no longer approved for student practice.
-- Archive instead of deleting so existing attempts keep their question snapshots.
UPDATE `exercise_bank`
SET `status` = 'archived', `updated_at` = unixepoch()
WHERE `is_ai_generated` = 1 AND `status` = 'published';
