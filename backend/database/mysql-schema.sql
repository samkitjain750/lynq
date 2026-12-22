-- Linkly MySQL schema — run in DBeaver against your MySQL server

CREATE DATABASE IF NOT EXISTS linkly CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE linkly;

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(30) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  display_name VARCHAR(80) NULL,
  bio TEXT NULL,
  avatar_url VARCHAR(500) NULL,
  showcase_qr_id CHAR(36) NULL,
  showcase_qr_caption VARCHAR(80) NULL,
  category VARCHAR(80) NULL,
  contact_email VARCHAR(255) NULL,
  contact_phone VARCHAR(30) NULL,
  contact_work_phone VARCHAR(30) NULL,
  contact_work_email VARCHAR(255) NULL,
  contact_company VARCHAR(120) NULL,
  contact_website VARCHAR(500) NULL,
  contact_tagline VARCHAR(160) NULL,
  contact_department VARCHAR(80) NULL,
  contact_industry VARCHAR(120) NULL,
  contact_address_line1 VARCHAR(120) NULL,
  contact_address_line2 VARCHAR(120) NULL,
  contact_city VARCHAR(80) NULL,
  contact_state VARCHAR(80) NULL,
  contact_postal_code VARCHAR(20) NULL,
  contact_country VARCHAR(80) NULL,
  contact_card_data JSON NULL,
  verified TINYINT(1) NOT NULL DEFAULT 0,
  custom_domain VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id CHAR(36) PRIMARY KEY,
  token VARCHAR(500) NOT NULL UNIQUE,
  user_id CHAR(36) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_refresh_tokens_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS links (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(200) NOT NULL,
  url VARCHAR(2000) NOT NULL,
  thumbnail VARCHAR(500) NULL,
  thumbnail_fit VARCHAR(16) NOT NULL DEFAULT 'contain',
  maps_display VARCHAR(16) NOT NULL DEFAULT 'embed',
  slug VARCHAR(60) NULL,
  description TEXT NULL,
  position INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  click_count INT NOT NULL DEFAULT 0,
  scheduled_at DATETIME NULL,
  scheduled_end_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY links_user_slug (user_id, slug),
  INDEX idx_links_user_position (user_id, position),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS social_links (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  platform VARCHAR(30) NOT NULL,
  url VARCHAR(2000) NOT NULL,
  position INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_social_links_user_position (user_id, position),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS themes (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  preset VARCHAR(30) NOT NULL DEFAULT 'light',
  template_id VARCHAR(64) NOT NULL DEFAULT 'business-card',
  background_color VARCHAR(20) NOT NULL DEFAULT '#ffffff',
  background_gradient VARCHAR(500) NULL,
  background_image VARCHAR(500) NULL,
  background_position VARCHAR(32) NULL,
  button_style VARCHAR(20) NOT NULL DEFAULT 'fill',
  button_radius INT NOT NULL DEFAULT 12,
  button_shadow VARCHAR(20) NOT NULL DEFAULT 'soft',
  button_color VARCHAR(20) NOT NULL DEFAULT '#000000',
  button_text_color VARCHAR(20) NOT NULL DEFAULT '#ffffff',
  font_family VARCHAR(50) NOT NULL DEFAULT 'Inter',
  text_color VARCHAR(20) NOT NULL DEFAULT '#000000',
  avatar_shape VARCHAR(20) NOT NULL DEFAULT 'circle',
  brand_logo VARCHAR(32) NULL,
  show_footer TINYINT(1) NOT NULL DEFAULT 1,
  show_forms TINYINT(1) NOT NULL DEFAULT 1,
  show_contact_card TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS saved_themes (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(80) NOT NULL,
  background_color VARCHAR(20) NOT NULL DEFAULT '#ffffff',
  background_gradient VARCHAR(500) NULL,
  background_image VARCHAR(500) NULL,
  background_position VARCHAR(32) NULL,
  button_style VARCHAR(20) NOT NULL DEFAULT 'fill',
  button_radius INT NOT NULL DEFAULT 12,
  button_shadow VARCHAR(20) NOT NULL DEFAULT 'soft',
  button_color VARCHAR(20) NOT NULL DEFAULT '#000000',
  button_text_color VARCHAR(20) NOT NULL DEFAULT '#ffffff',
  font_family VARCHAR(50) NOT NULL DEFAULT 'Inter',
  text_color VARCHAR(20) NOT NULL DEFAULT '#000000',
  avatar_shape VARCHAR(20) NOT NULL DEFAULT 'circle',
  brand_logo VARCHAR(32) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_saved_themes_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS profile_views (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  ip VARCHAR(45) NULL,
  country VARCHAR(80) NULL,
  device VARCHAR(30) NULL,
  browser VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_profile_views_user_time (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS link_clicks (
  id CHAR(36) PRIMARY KEY,
  link_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  ip VARCHAR(45) NULL,
  country VARCHAR(80) NULL,
  device VARCHAR(30) NULL,
  browser VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_link_clicks_user_time (user_id, created_at),
  INDEX idx_link_clicks_link (link_id),
  FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_saves (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  ip VARCHAR(45) NULL,
  country VARCHAR(80) NULL,
  device VARCHAR(30) NULL,
  browser VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_contact_saves_user_time (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
