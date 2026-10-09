DROP INDEX IF EXISTS `practical_submissions_context_unique`;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `practical_submissions_feed_idx` ON `practical_submissions` (`student_id`,`activity_version_id`,`context_key`,`created_at`);
