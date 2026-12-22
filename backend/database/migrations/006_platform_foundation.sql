-- Additive platform tables — does not alter existing link/theme/subscribe behavior.

ALTER TABLE users ADD COLUMN role VARCHAR(30) NOT NULL DEFAULT 'owner' AFTER custom_domain;

CREATE TABLE IF NOT EXISTS campus_partners (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  referral_code VARCHAR(32) NOT NULL UNIQUE,
  display_name VARCHAR(120) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS partner_businesses (
  id CHAR(36) PRIMARY KEY,
  partner_id CHAR(36) NOT NULL,
  business_user_id CHAR(36) NOT NULL,
  referral_code_used VARCHAR(32) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_business (partner_id, business_user_id),
  INDEX idx_partner_businesses_partner (partner_id),
  INDEX idx_partner_businesses_business (business_user_id),
  FOREIGN KEY (partner_id) REFERENCES campus_partners(id) ON DELETE CASCADE,
  FOREIGN KEY (business_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS commission_ledger (
  id CHAR(36) PRIMARY KEY,
  partner_id CHAR(36) NOT NULL,
  business_user_id CHAR(36) NOT NULL,
  event_type VARCHAR(40) NOT NULL,
  amount_cents INT NOT NULL DEFAULT 0,
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  reference_id VARCHAR(64) NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_commission_partner (partner_id, status),
  FOREIGN KEY (partner_id) REFERENCES campus_partners(id) ON DELETE CASCADE,
  FOREIGN KEY (business_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS crm_leads (
  id CHAR(36) PRIMARY KEY,
  business_user_id CHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  email VARCHAR(255) NULL,
  message TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new',
  source VARCHAR(40) NOT NULL DEFAULT 'profile_form',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_crm_leads_business_status (business_user_id, status),
  FOREIGN KEY (business_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS qr_assets (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  qr_type VARCHAR(30) NOT NULL DEFAULT 'business',
  label VARCHAR(120) NULL,
  target_path VARCHAR(500) NOT NULL,
  scan_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_qr_assets_user (user_id, qr_type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS subscription_plans (
  id CHAR(36) PRIMARY KEY,
  slug VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  price_cents INT NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  interval_months INT NOT NULL DEFAULT 1,
  features_json JSON NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_subscriptions (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  plan_id CHAR(36) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_subscriptions_user (user_id, status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS platform_events (
  id CHAR(36) PRIMARY KEY,
  business_user_id CHAR(36) NULL,
  event_type VARCHAR(60) NOT NULL,
  payload_json JSON NULL,
  ip VARCHAR(45) NULL,
  device VARCHAR(40) NULL,
  browser VARCHAR(80) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_events_type_time (event_type, created_at),
  INDEX idx_platform_events_business (business_user_id, created_at)
) ENGINE=InnoDB;
