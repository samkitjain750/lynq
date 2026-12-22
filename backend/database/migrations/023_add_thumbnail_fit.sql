ALTER TABLE links
  ADD COLUMN thumbnail_fit VARCHAR(16) NOT NULL DEFAULT 'contain' AFTER thumbnail;
