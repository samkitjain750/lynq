-- Run in DBeaver if links table already exists without this column
USE linkly;
ALTER TABLE links ADD COLUMN scheduled_end_at DATETIME NULL AFTER scheduled_at;
