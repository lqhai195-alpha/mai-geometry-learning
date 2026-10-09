CREATE TABLE `real_world_problems` (
  `id` text PRIMARY KEY NOT NULL,
  `teacher_id` text NOT NULL REFERENCES `learning_users`(`id`) ON DELETE cascade,
  `lesson_key` text NOT NULL,
  `prompt` text NOT NULL,
  `image_object_key` text NOT NULL,
  `image_mime_type` text NOT NULL,
  `image_file_name` text NOT NULL,
  `created_at` integer DEFAULT (unixepoch()) NOT NULL,
  `updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `real_world_problems_teacher_lesson_unique` ON `real_world_problems` (`teacher_id`, `lesson_key`);
--> statement-breakpoint
CREATE TABLE `real_world_problem_submissions` (
  `id` text PRIMARY KEY NOT NULL,
  `problem_id` text NOT NULL REFERENCES `real_world_problems`(`id`) ON DELETE cascade,
  `student_id` text NOT NULL REFERENCES `learning_users`(`id`) ON DELETE cascade,
  `assignment_id` text REFERENCES `assignments`(`id`) ON DELETE set null,
  `answer_text` text,
  `file_object_key` text,
  `file_mime_type` text,
  `file_file_name` text,
  `file_byte_size` integer,
  `submitted_at` integer DEFAULT (unixepoch()) NOT NULL,
  `updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `real_world_problem_submissions_student_problem_unique` ON `real_world_problem_submissions` (`student_id`, `problem_id`);
--> statement-breakpoint
CREATE INDEX `real_world_problem_submissions_problem_submitted_idx` ON `real_world_problem_submissions` (`problem_id`, `submitted_at`);
