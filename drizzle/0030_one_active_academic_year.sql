CREATE UNIQUE INDEX IF NOT EXISTS `academic_years_active_unique` ON `academic_years` (`status`) WHERE `status` = 'active';
