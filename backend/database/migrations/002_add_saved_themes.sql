-- Saved custom themes per user
CREATE TABLE IF NOT EXISTS saved_themes (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(80) NOT NULL,
  background_color VARCHAR(20) NOT NULL DEFAULT '#ffffff',
  background_gradient VARCHAR(500) NULL,
  background_image VARCHAR(500) NULL,
  button_style VARCHAR(20) NOT NULL DEFAULT 'fill',
  button_radius INT NOT NULL DEFAULT 12,
  button_shadow VARCHAR(20) NOT NULL DEFAULT 'soft',
  button_color VARCHAR(20) NOT NULL DEFAULT '#000000',
  button_text_color VARCHAR(20) NOT NULL DEFAULT '#ffffff',
  font_family VARCHAR(50) NOT NULL DEFAULT 'Inter',
  text_color VARCHAR(20) NOT NULL DEFAULT '#000000',
  avatar_shape VARCHAR(20) NOT NULL DEFAULT 'circle',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_saved_themes_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
