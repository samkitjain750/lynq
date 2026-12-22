ALTER TABLE users
  ADD COLUMN username_changed_at DATETIME NULL DEFAULT NULL AFTER username;
