ALTER TABLE `assignments` ADD `assignment_kind` text DEFAULT 'lesson' NOT NULL;
--> statement-breakpoint
ALTER TABLE `assignments` ADD `practical_activity_version_id` text;
--> statement-breakpoint
ALTER TABLE `assignments` ADD `submission_required` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TABLE `practical_activity_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`lesson_key` text NOT NULL,
	`activity_key` text NOT NULL,
	`version` integer NOT NULL,
	`title` text NOT NULL,
	`activity_kind` text NOT NULL,
	`content_snapshot` text NOT NULL,
	`rubric_snapshot` text NOT NULL,
	`provenance_snapshot` text DEFAULT '{}' NOT NULL,
	`status` text DEFAULT 'published' NOT NULL,
	`published_at` integer NOT NULL,
	`retired_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `practical_activity_versions_number_unique` ON `practical_activity_versions` (`lesson_key`,`activity_key`,`version`);
--> statement-breakpoint
CREATE INDEX `practical_activity_versions_lesson_status_idx` ON `practical_activity_versions` (`lesson_key`,`status`);
--> statement-breakpoint
CREATE TABLE `practical_submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`activity_version_id` text NOT NULL,
	`context_key` text NOT NULL,
	`assignment_id` text,
	`teacher_id_at_submission` text,
	`classroom_id_at_submission` text,
	`academic_year_id_at_submission` text,
	`attribution_source` text NOT NULL,
	`status` text DEFAULT 'uploading' NOT NULL,
	`latest_attempt_id` text,
	`latest_attempt_number` integer DEFAULT 0 NOT NULL,
	`last_teacher_action_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`activity_version_id`) REFERENCES `practical_activity_versions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`teacher_id_at_submission`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`classroom_id_at_submission`) REFERENCES `classrooms`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`academic_year_id_at_submission`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `practical_submissions_context_unique` ON `practical_submissions` (`student_id`,`activity_version_id`,`context_key`);
--> statement-breakpoint
CREATE INDEX `practical_submissions_management_idx` ON `practical_submissions` (`teacher_id_at_submission`,`classroom_id_at_submission`,`status`,`updated_at`);
--> statement-breakpoint
CREATE TABLE `practical_submission_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`attempt_number` integer NOT NULL,
	`activity_version_id` text NOT NULL,
	`checklist_snapshot` text DEFAULT '{}' NOT NULL,
	`student_note` text,
	`status` text DEFAULT 'uploading' NOT NULL,
	`submitted_at` integer,
	`teacher_viewed_at` integer,
	`redo_requested_at` integer,
	`pruned_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`submission_id`) REFERENCES `practical_submissions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`activity_version_id`) REFERENCES `practical_activity_versions`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `practical_submission_attempts_number_unique` ON `practical_submission_attempts` (`submission_id`,`attempt_number`);
--> statement-breakpoint
CREATE INDEX `practical_submission_attempts_submission_created_idx` ON `practical_submission_attempts` (`submission_id`,`created_at`);
--> statement-breakpoint
CREATE TABLE `practical_submission_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`attempt_id` text NOT NULL,
	`asset_kind` text NOT NULL,
	`object_key` text NOT NULL,
	`original_file_name` text NOT NULL,
	`mime_type` text NOT NULL,
	`byte_size` integer NOT NULL,
	`checksum` text,
	`width` integer,
	`height` integer,
	`duration_seconds` real,
	`upload_status` text DEFAULT 'pending' NOT NULL,
	`deletion_status` text DEFAULT 'retained' NOT NULL,
	`uploaded_at` integer,
	`deleted_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`attempt_id`) REFERENCES `practical_submission_attempts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `practical_submission_assets_object_key_unique` ON `practical_submission_assets` (`object_key`);
--> statement-breakpoint
CREATE INDEX `practical_submission_assets_attempt_status_idx` ON `practical_submission_assets` (`attempt_id`,`upload_status`);
--> statement-breakpoint
CREATE INDEX `practical_submission_assets_deletion_idx` ON `practical_submission_assets` (`deletion_status`,`updated_at`);
--> statement-breakpoint
CREATE TABLE `practical_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`attempt_id` text NOT NULL,
	`author_id` text NOT NULL,
	`comment_kind` text DEFAULT 'feedback' NOT NULL,
	`body` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`submission_id`) REFERENCES `practical_submissions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attempt_id`) REFERENCES `practical_submission_attempts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `practical_comments_submission_created_idx` ON `practical_comments` (`submission_id`,`created_at`);
--> statement-breakpoint
CREATE TABLE `practical_moderation_events` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`attempt_id` text,
	`actor_id` text,
	`event_type` text NOT NULL,
	`metadata` text DEFAULT '{}' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`submission_id`) REFERENCES `practical_submissions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attempt_id`) REFERENCES `practical_submission_attempts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`actor_id`) REFERENCES `learning_users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `practical_moderation_events_submission_created_idx` ON `practical_moderation_events` (`submission_id`,`created_at`);
--> statement-breakpoint
INSERT INTO `practical_activity_versions` (`id`,`lesson_key`,`activity_key`,`version`,`title`,`activity_kind`,`content_snapshot`,`rubric_snapshot`,`provenance_snapshot`,`status`,`published_at`) VALUES
('rectangular-prism-basic-build-v1','rectangular_prism','basic_build',1,'Xếp khối hộp chữ nhật bằng bìa','basic_build','{"stepIds":["prepare","measure","draw-net","add-tabs","cut","score-fold","glue","verify"]}','{"criteria":["Đúng dạng hình hộp chữ nhật","Các mặt ghép kín và chắc","Đo, ghi đủ chiều dài, chiều rộng, chiều cao","Biết đối chiếu kích thước với công thức"]}','{"source":"curriculum-team","assetMode":"deterministic-svg"}','published',1786896000),
('rectangular-prism-creative-build-v1','rectangular_prism','creative_build',1,'Sáng tạo đồ vật từ khối hộp chữ nhật','creative_build','{"stepIds":["choose-idea","sketch","plan-parts","build","decorate","measure-explain","photograph"]}','{"criteria":["Sản phẩm sử dụng ít nhất một khối hộp chữ nhật","Kết cấu sử dụng được hoặc đứng vững","Chỉ ra được chiều dài, chiều rộng, chiều cao","Trình bày được ý tưởng và cách làm"]}','{"source":"curriculum-team","assetMode":"deterministic-svg"}','published',1786896000);
