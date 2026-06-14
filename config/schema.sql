-- mailsender — database schema (MySQL / utf8mb4)
-- Run after creating the database:
--   mysql -uroot -p mailsender < config/schema.sql

SET NAMES utf8mb4;

-- Single owner account (seeded by config/seed.php)
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- App settings — always exactly one row (id = 1)
CREATE TABLE IF NOT EXISTS settings (
  id                  INT UNSIGNED NOT NULL DEFAULT 1,
  smtp_host           VARCHAR(255) NULL,
  smtp_port           INT NULL,
  smtp_encryption     VARCHAR(16)  NULL,
  smtp_user           VARCHAR(255) NULL,
  smtp_pass           VARCHAR(255) NULL,
  smtp_from           VARCHAR(255) NULL,
  imap_host           VARCHAR(255) NULL,
  imap_port           INT NULL,
  imap_encryption     VARCHAR(16)  NULL,
  imap_user           VARCHAR(255) NULL,
  imap_pass           VARCHAR(255) NULL,
  imap_sent_folder    VARCHAR(128) NULL,
  save_to_sent        TINYINT(1) NOT NULL DEFAULT 1,
  default_sender_name VARCHAR(255) NULL,
  reply_to            VARCHAR(255) NULL,
  brand_logo          VARCHAR(512) NULL,
  brand_footer        TEXT NULL,
  brand_primary_color VARCHAR(16)  NULL DEFAULT '#1A1A1A',
  daily_quota         INT NOT NULL DEFAULT 200,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO settings (id) VALUES (1);

-- Saved email templates (block-based)
CREATE TABLE IF NOT EXISTS templates (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(255) NOT NULL,
  subject    VARCHAR(255) NOT NULL DEFAULT '',
  blocks     JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sent email records
CREATE TABLE IF NOT EXISTS emails (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  recipient       VARCHAR(255) NOT NULL,
  template_id     INT UNSIGNED NULL,
  template_name   VARCHAR(255) NULL,
  subject         VARCHAR(255) NOT NULL DEFAULT '',
  rendered_html   MEDIUMTEXT NOT NULL,
  personalization JSON NULL,
  status          ENUM('sent','failed') NOT NULL DEFAULT 'sent',
  error_message   TEXT NULL,
  sent_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_emails_recipient (recipient),
  KEY idx_emails_sent_at (sent_at),
  CONSTRAINT fk_emails_template FOREIGN KEY (template_id)
    REFERENCES templates(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
