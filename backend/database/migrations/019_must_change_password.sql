ALTER TABLE users
  ADD COLUMN must_change_password TINYINT(1) NOT NULL DEFAULT 0 AFTER role,
  ADD COLUMN password_changed_at DATETIME NULL AFTER must_change_password,
  ADD COLUMN created_by_partner_id CHAR(36) NULL AFTER password_changed_at;
