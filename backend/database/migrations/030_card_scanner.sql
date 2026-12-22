-- Visiting Card Scanner — additive tables for card → profile pipeline.
-- Match users.id charset (utf8mb4_unicode_ci) for foreign keys.

CREATE TABLE IF NOT EXISTS scanned_cards (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
  operator_user_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'uploaded',
  stage VARCHAR(40) NOT NULL DEFAULT 'upload',
  generated_user_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  profile_username VARCHAR(50) NULL,
  profile_url VARCHAR(500) NULL,
  duplicate_match_user_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  whatsapp_status VARCHAR(30) NOT NULL DEFAULT 'pending',
  whatsapp_phone VARCHAR(30) NULL,
  activation_token VARCHAR(64) NULL,
  selected_logo_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
  error_message TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  processed_at DATETIME NULL,
  reviewed_at DATETIME NULL,
  profile_created_at DATETIME NULL,
  INDEX idx_scanned_cards_operator (operator_user_id, created_at DESC),
  INDEX idx_scanned_cards_status (status),
  INDEX idx_scanned_cards_generated_user (generated_user_id),
  FOREIGN KEY (operator_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (generated_user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (duplicate_match_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS scanned_card_images (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
  scanned_card_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  side ENUM('front', 'back') NOT NULL,
  original_url VARCHAR(500) NOT NULL,
  processed_url VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_card_side (scanned_card_id, side),
  FOREIGN KEY (scanned_card_id) REFERENCES scanned_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS extracted_contacts (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
  scanned_card_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL UNIQUE,
  data_json JSON NOT NULL,
  confidence_json JSON NULL,
  conflicts_json JSON NULL,
  qr_data_json JSON NULL,
  design_json JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (scanned_card_id) REFERENCES scanned_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS extracted_logos (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
  scanned_card_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  original_url VARCHAR(500) NOT NULL,
  cleaned_url VARCHAR(500) NULL,
  bbox_json JSON NULL,
  is_selected TINYINT(1) NOT NULL DEFAULT 0,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  label VARCHAR(120) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_extracted_logos_card (scanned_card_id),
  FOREIGN KEY (scanned_card_id) REFERENCES scanned_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS card_processing_logs (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
  scanned_card_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  stage VARCHAR(40) NOT NULL,
  status VARCHAR(20) NOT NULL,
  message TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_processing_logs_card (scanned_card_id, created_at),
  FOREIGN KEY (scanned_card_id) REFERENCES scanned_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS whatsapp_delivery_logs (
  id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
  scanned_card_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  phone VARCHAR(30) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  provider VARCHAR(40) NULL,
  provider_ref VARCHAR(120) NULL,
  error_message TEXT NULL,
  wa_url VARCHAR(1000) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_whatsapp_logs_card (scanned_card_id, created_at DESC),
  FOREIGN KEY (scanned_card_id) REFERENCES scanned_cards(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
