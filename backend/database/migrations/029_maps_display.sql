ALTER TABLE links
  ADD COLUMN maps_display VARCHAR(16) NOT NULL DEFAULT 'embed' AFTER thumbnail_fit;
