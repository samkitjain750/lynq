ALTER TABLE themes
  ADD COLUMN background_position VARCHAR(32) NULL DEFAULT NULL AFTER background_image;

ALTER TABLE saved_themes
  ADD COLUMN background_position VARCHAR(32) NULL DEFAULT NULL AFTER background_image;
