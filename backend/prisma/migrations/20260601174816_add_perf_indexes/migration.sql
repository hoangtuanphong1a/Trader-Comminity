-- CreateIndex
CREATE INDEX `courses_created_at_idx` ON `courses`(`created_at`);

-- CreateIndex
CREATE INDEX `user_courses_completed_completed_at_idx` ON `user_courses`(`completed`, `completed_at`);

-- CreateIndex
CREATE INDEX `user_videos_watched_watched_at_idx` ON `user_videos`(`watched`, `watched_at`);
