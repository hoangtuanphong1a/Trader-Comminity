-- AlterTable
ALTER TABLE `videos` ADD COLUMN `content_text` TEXT NULL,
    ADD COLUMN `content_type` VARCHAR(20) NOT NULL DEFAULT 'video',
    MODIFY `video_url` VARCHAR(500) NULL;
