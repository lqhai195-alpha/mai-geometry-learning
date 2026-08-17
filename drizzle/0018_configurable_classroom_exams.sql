ALTER TABLE `assessment_definition_versions` ADD COLUMN `shape_keys` text;
--> statement-breakpoint
ALTER TABLE `assessment_definition_versions` ADD COLUMN `difficulty` text DEFAULT 'medium' NOT NULL;
