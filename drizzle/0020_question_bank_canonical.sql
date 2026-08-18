ALTER TABLE `exercise_bank` ADD `grade_level` integer;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `skill_code` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `subtopic_code` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `correct_option_id` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `answer_spec` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `hint` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `asset_spec` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `canonical_key` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `variant_family_id` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `source_kind` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `source_file` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `source_page` integer;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `source_item_no` text;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `status` text DEFAULT 'published' NOT NULL;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `is_ai_generated` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `exercise_bank` ADD `updated_at` integer DEFAULT (unixepoch()) NOT NULL;
--> statement-breakpoint
UPDATE `exercise_bank` SET `is_ai_generated` = 1;
--> statement-breakpoint
CREATE UNIQUE INDEX `exercise_bank_canonical_key_unique` ON `exercise_bank` (`canonical_key`);
--> statement-breakpoint
CREATE INDEX `exercise_bank_shape_status_idx` ON `exercise_bank` (`shape_key`,`status`);
--> statement-breakpoint
CREATE INDEX `exercise_bank_taxonomy_idx` ON `exercise_bank` (`shape_key`,`skill_code`,`subtopic_code`,`difficulty`);
