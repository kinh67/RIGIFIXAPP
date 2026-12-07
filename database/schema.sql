CREATE DATABASE IF NOT EXISTS rigifix_app
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rigifix_app;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY users_email_unique (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_setup (
  id TINYINT UNSIGNED NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

INSERT IGNORE INTO admin_setup (id)
SELECT 1 FROM users WHERE role = 'admin' LIMIT 1;

CREATE TABLE IF NOT EXISTS api_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY api_tokens_hash_unique (token_hash),
  KEY api_tokens_user_idx (user_id),
  KEY api_tokens_expiry_idx (expires_at),
  CONSTRAINT api_tokens_user_fk
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS service_catalog (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  category ENUM('Phones', 'Computers', 'Networking', 'Other') NOT NULL,
  icon VARCHAR(16) NOT NULL DEFAULT '+',
  description VARCHAR(255) NOT NULL DEFAULT '',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY service_catalog_name_unique (name)
) ENGINE=InnoDB;

INSERT IGNORE INTO service_catalog (name, category, icon, description) VALUES
  ('Screen repair', 'Phones', '▣', 'Cracked or unresponsive screens'),
  ('Phone unlocking', 'Phones', '⌑', 'Unlocking and network support'),
  ('Flashing & software', 'Phones', '↻', 'Software fixes and firmware'),
  ('Water damage', 'Phones', '◉', 'Inspection and liquid damage repair'),
  ('Battery replacement', 'Phones', '▰', 'Battery, charging and power issues'),
  ('Computer repair', 'Computers', '▤', 'Laptop and desktop diagnostics'),
  ('Networking', 'Networking', '⌁', 'Wi-Fi, routers and network setup'),
  ('Other repair', 'Other', '+', 'Tell us what needs fixing');

CREATE TABLE IF NOT EXISTS repair_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ticket_number VARCHAR(32) NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  service_id BIGINT UNSIGNED NULL,
  service_name VARCHAR(120) NOT NULL,
  device VARCHAR(160) NOT NULL,
  issue TEXT NOT NULL,
  customer_name VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  status ENUM('request_received', 'diagnosing', 'in_repair', 'ready_for_pickup', 'completed')
    NOT NULL DEFAULT 'request_received',
  admin_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY repair_ticket_unique (ticket_number),
  KEY repair_user_created_idx (user_id, created_at),
  KEY repair_status_created_idx (status, created_at),
  CONSTRAINT repair_user_fk
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT repair_service_fk
    FOREIGN KEY (service_id) REFERENCES service_catalog (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS repair_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  repair_id BIGINT UNSIGNED NOT NULL,
  changed_by BIGINT UNSIGNED NULL,
  old_status VARCHAR(32) NULL,
  new_status VARCHAR(32) NOT NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY repair_history_created_idx (repair_id, created_at),
  CONSTRAINT repair_history_repair_fk
    FOREIGN KEY (repair_id) REFERENCES repair_requests (id) ON DELETE CASCADE,
  CONSTRAINT repair_history_user_fk
    FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  repair_id BIGINT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY notification_user_created_idx (user_id, created_at),
  CONSTRAINT notification_user_fk
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT notification_repair_fk
    FOREIGN KEY (repair_id) REFERENCES repair_requests (id) ON DELETE CASCADE
) ENGINE=InnoDB;
