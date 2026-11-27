-- 可重复执行的性能升级脚本（适用于已初始化的 club_management 数据库）
USE club_management;

DELIMITER //

DROP PROCEDURE IF EXISTS add_column_if_missing//
CREATE PROCEDURE add_column_if_missing()
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 's_activity_signup'
      AND COLUMN_NAME = 'status'
  ) THEN
    ALTER TABLE s_activity_signup
      ADD COLUMN status ENUM('待审批','已通过','已驳回')
      NOT NULL DEFAULT '待审批' AFTER signup_time;
  END IF;
END//

DROP PROCEDURE IF EXISTS add_index_if_missing//
CREATE PROCEDURE add_index_if_missing(
  IN p_table VARCHAR(64),
  IN p_index VARCHAR(64),
  IN p_ddl TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND INDEX_NAME = p_index
  ) THEN
    SET @ddl = p_ddl;
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END//

DELIMITER ;

CALL add_column_if_missing();

CALL add_index_if_missing(
  's_user',
  'idx_user_role_status',
  'ALTER TABLE s_user ADD INDEX idx_user_role_status (role, status)'
);
CALL add_index_if_missing(
  's_club',
  'idx_club_category',
  'ALTER TABLE s_club ADD INDEX idx_club_category (category)'
);
CALL add_index_if_missing(
  's_club',
  'idx_club_recruit',
  'ALTER TABLE s_club ADD INDEX idx_club_recruit (recruit)'
);
CALL add_index_if_missing(
  's_club_member',
  'idx_member_user',
  'ALTER TABLE s_club_member ADD INDEX idx_member_user (user_id)'
);
CALL add_index_if_missing(
  's_club_member',
  'idx_member_join_date',
  'ALTER TABLE s_club_member ADD INDEX idx_member_join_date (join_date)'
);
CALL add_index_if_missing(
  's_club_application',
  'idx_app_user_status',
  'ALTER TABLE s_club_application ADD INDEX idx_app_user_status (user_id, status)'
);
CALL add_index_if_missing(
  's_club_application',
  'idx_app_club_status',
  'ALTER TABLE s_club_application ADD INDEX idx_app_club_status (club_id, status)'
);
CALL add_index_if_missing(
  's_club_application',
  'idx_app_apply_time',
  'ALTER TABLE s_club_application ADD INDEX idx_app_apply_time (apply_time)'
);
CALL add_index_if_missing(
  's_activity',
  'idx_activity_club_status',
  'ALTER TABLE s_activity ADD INDEX idx_activity_club_status (club_id, status)'
);
CALL add_index_if_missing(
  's_activity',
  'idx_activity_created_at',
  'ALTER TABLE s_activity ADD INDEX idx_activity_created_at (created_at)'
);
CALL add_index_if_missing(
  's_activity_signup',
  'idx_signup_user_time',
  'ALTER TABLE s_activity_signup ADD INDEX idx_signup_user_time (user_id, signup_time)'
);
CALL add_index_if_missing(
  's_activity_signup',
  'idx_signup_activity_status',
  'ALTER TABLE s_activity_signup ADD INDEX idx_signup_activity_status (activity_id, status)'
);

DROP PROCEDURE add_column_if_missing;
DROP PROCEDURE add_index_if_missing;
