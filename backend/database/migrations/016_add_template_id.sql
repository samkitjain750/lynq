-- Identity template per user (profession / use-case, not color theme)
ALTER TABLE themes
  ADD COLUMN template_id VARCHAR(64) NOT NULL DEFAULT 'business-card' AFTER preset;
