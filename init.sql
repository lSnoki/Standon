CREATE DATABASE IF NOT EXISTS Standon
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE Standon;

CREATE TABLE IF NOT EXISTS account (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS models (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uploaded_by INT UNSIGNED NULL,
  name VARCHAR(150) NOT NULL,
  category ENUM('venue', 'prefab', 'custom_stand') NOT NULL DEFAULT 'prefab',
  file_url VARCHAR(500) NOT NULL,
  default_scale DECIMAL(5,2) NOT NULL DEFAULT 1.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_models_account FOREIGN KEY (uploaded_by) REFERENCES account(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS event (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  venue_model_id INT UNSIGNED NULL,
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  stand_deadline_at DATETIME NULL,
  max_width DOUBLE NOT NULL DEFAULT 10.0,
  max_depth DOUBLE NOT NULL DEFAULT 10.0,
  max_height DOUBLE NOT NULL DEFAULT 4.0,
  space_gap DOUBLE NOT NULL DEFAULT 0.0,
  separation_mode ENUM('none', 'aisle', 'buffer') NOT NULL DEFAULT 'none',
  is_hidden TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_event_venue_model FOREIGN KEY (venue_model_id) REFERENCES models(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS event_markers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  label VARCHAR(120) NOT NULL,
  kind ENUM('start_point', 'sign', 'aisle', 'space_guide') NOT NULL DEFAULT 'sign',
  pos_x DOUBLE NOT NULL,
  pos_y DOUBLE NOT NULL DEFAULT 0,
  pos_z DOUBLE NOT NULL,
  rotation_y DOUBLE NOT NULL DEFAULT 0,
  CONSTRAINT fk_markers_event FOREIGN KEY (event_id) REFERENCES event(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS spaces (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL,
  kind ENUM('standard', 'corner', 'island', 'premium') NOT NULL DEFAULT 'standard',
  pos_x DOUBLE NOT NULL,
  pos_y DOUBLE NOT NULL DEFAULT 0,
  pos_z DOUBLE NOT NULL,
  width DOUBLE NOT NULL,
  depth DOUBLE NOT NULL,
  height DOUBLE NULL,
  price_cents INT UNSIGNED NOT NULL,
  status ENUM('available', 'held', 'booked') NOT NULL DEFAULT 'available',
  held_by_account_id INT UNSIGNED NULL,
  held_at DATETIME NULL,
  hold_expires_at DATETIME NULL,
  booked_by_account_id INT UNSIGNED NULL,
  booked_at DATETIME NULL,
  UNIQUE KEY uq_event_space_code (event_id, code),
  CONSTRAINT fk_spaces_event FOREIGN KEY (event_id) REFERENCES event(id) ON DELETE CASCADE,
  CONSTRAINT fk_spaces_held_by FOREIGN KEY (held_by_account_id) REFERENCES account(id) ON DELETE SET NULL,
  CONSTRAINT fk_spaces_booked_by FOREIGN KEY (booked_by_account_id) REFERENCES account(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS cart (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id INT UNSIGNED NOT NULL,
  space_id INT UNSIGNED NOT NULL,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_account_space (account_id, space_id),
  CONSTRAINT fk_cart_account FOREIGN KEY (account_id) REFERENCES account(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saves (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id INT UNSIGNED NOT NULL,
  title VARCHAR(140) NOT NULL DEFAULT 'Draft Stand',
  layout_json JSON NOT NULL,
  validation_errors_json JSON NULL,
  is_valid TINYINT(1) NOT NULL DEFAULT 0,
  is_public TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_saves_account FOREIGN KEY (account_id) REFERENCES account(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS save_spaces (
  save_id INT UNSIGNED NOT NULL,
  space_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (save_id, space_id),
  CONSTRAINT fk_save_spaces_save FOREIGN KEY (save_id) REFERENCES saves(id) ON DELETE CASCADE,
  CONSTRAINT fk_save_spaces_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
);

-- mdp = Password123!
INSERT IGNORE INTO account (id, email, password_hash, role) VALUES
  (1, 'admin@standon.local', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin'),
  (2, 'exposant@standon.local', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'user');

INSERT IGNORE INTO models (id, uploaded_by, name, category, file_url, default_scale) VALUES
  (1, 1, 'Salle Principale Palais', 'venue', '/models/venue_hall.glb', 1.00),
  (2, 1, 'Table Exposant 2m', 'prefab', '/models/table_2m.glb', 1.00),
  (3, 1, 'Présentoir Prints & Merch', 'prefab', '/models/display_merch.glb', 1.00),
  (4, 1, 'Structure Arrière 3m', 'prefab', '/models/backdrop_3m.glb', 1.00);

INSERT IGNORE INTO event
  (id, name, venue_model_id, starts_at, ends_at, stand_deadline_at, max_width, max_depth, max_height, space_gap, separation_mode, is_hidden)
VALUES
  (1, 'Otakuthon - Hall Exposants', 1, '2027-08-06 09:00:00', '2027-08-08 18:00:00', '2027-07-01 23:59:59', 12.0, 12.0, 4.5, 0.0, 'aisle', 0),
  (2, 'Salon Brouillon Caché', NULL, '2027-09-10 10:00:00', '2027-09-12 17:00:00', '2027-08-15 23:59:59', 8.0, 8.0, 3.8, 0.5, 'buffer', 1);

INSERT IGNORE INTO spaces
  (id, event_id, code, kind, pos_x, pos_y, pos_z, width, depth, height, price_cents, status)
VALUES
  (1, 1, 'A01', 'standard', 0.0, 0.0, 0.0, 3.0, 3.0, NULL, 45000, 'available'),
  (2, 1, 'A02', 'standard', 3.0, 0.0, 0.0, 3.0, 3.0, NULL, 45000, 'available'),
  (3, 1, 'A03', 'corner',   6.0, 0.0, 0.0, 3.0, 3.0, NULL, 55000, 'available'),
  (4, 1, 'B01', 'island',   0.0, 0.0, 6.0, 4.0, 4.0, 3.5,  80000, 'booked');

INSERT IGNORE INTO event_markers
  (id, event_id, label, kind, pos_x, pos_y, pos_z, rotation_y)
VALUES
  (1, 1, 'Entrée Principale', 'start_point', 0.0, 0.0, 14.0, 0.0),
  (2, 1, 'Allée A', 'aisle', 4.5, 0.0, 3.8, 0.0),
  (3, 1, 'Avant des stands A01-A03', 'space_guide', 4.5, 0.0, 3.1, 0.0),
  (4, 1, 'Sortie / Toilettes Nord', 'sign', -8.0, 0.0, -6.0, 1.57);
