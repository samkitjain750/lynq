ALTER TABLE themes
  ADD COLUMN brand_logo VARCHAR(32) NULL DEFAULT NULL AFTER avatar_shape;

ALTER TABLE saved_themes
  ADD COLUMN brand_logo VARCHAR(32) NULL DEFAULT NULL AFTER avatar_shape;
