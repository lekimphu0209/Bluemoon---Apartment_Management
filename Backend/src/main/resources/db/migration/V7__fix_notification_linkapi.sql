-- V7: Chuẩn hóa tên cột notifications.link_api
-- Bối cảnh: entity Notification.linkAPI được Hibernate map thành cột 'linkapi'
-- (không gạch dưới, do acronym viết hoa cuối từ). DB cũ tạo bằng ddl-auto=update
-- có cột 'linkapi', còn V1 baseline viết 'link_api'. Entity đã fix bằng
-- @Column(name="link_api") nên cột chuẩn là link_api.
-- Migration này rename 'linkapi' -> 'link_api' nếu DB cũ còn cột 'linkapi'.
-- Trên DB mới (đã có link_api) thì no-op.

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'notifications'
    AND COLUMN_NAME = 'linkapi'
);
SET @sql := IF(@col_exists > 0,
  'ALTER TABLE notifications CHANGE COLUMN linkapi link_api VARCHAR(255) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
