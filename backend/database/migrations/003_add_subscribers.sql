-- Email subscribe settings and subscriber list per profile

CREATE TABLE IF NOT EXISTS subscribe_settings (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  enabled TINYINT(1) NOT NULL DEFAULT 0,
  title VARCHAR(120) NOT NULL DEFAULT 'Subscribe',
  description VARCHAR(500) NULL,
  button_text VARCHAR(60) NOT NULL DEFAULT 'Subscribe',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS subscribers (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  email VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY subscribers_user_email (user_id, email),
  INDEX idx_subscribers_user_time (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
