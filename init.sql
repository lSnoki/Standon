CREATE DATABASE IF NOT EXISTS Standon
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE Standon;

CREATE TABLE account (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE models (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uploaded_by INT UNSIGNED NULL,
  name VARCHAR(150) NOT NULL,
  category ENUM('venue', 'prefab', 'custom_stand') NOT NULL DEFAULT 'prefab',
  file_url VARCHAR(500) NOT NULL,
  default_scale DECIMAL(5,2) NOT NULL DEFAULT 1.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_models_account FOREIGN KEY (uploaded_by) REFERENCES account(id) ON DELETE SET NULL
);

CREATE TABLE event (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  venue_model_id INT UNSIGNED NULL,
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  stand_deadline_at DATETIME NULL,
  max_width DOUBLE NOT NULL DEFAULT 10.0,
  max_depth DOUBLE NOT NULL DEFAULT 10.0,
  max_height DOUBLE NOT NULL DEFAULT 4.0,
  is_hidden TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_event_venue_model FOREIGN KEY (venue_model_id) REFERENCES models(id) ON DELETE SET NULL
);

CREATE TABLE spaces (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL,
  pos_x DOUBLE NOT NULL,
  pos_y DOUBLE NOT NULL DEFAULT 0,
  pos_z DOUBLE NOT NULL,
  width DOUBLE NOT NULL,
  depth DOUBLE NOT NULL,
  height DOUBLE NULL,
  price_cents INT UNSIGNED NOT NULL,
  status ENUM('available', 'held', 'booked') NOT NULL DEFAULT 'available',
  UNIQUE KEY uq_event_space_code (event_id, code),
  CONSTRAINT fk_spaces_event FOREIGN KEY (event_id) REFERENCES event(id) ON DELETE CASCADE
);

CREATE TABLE cart (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id INT UNSIGNED NOT NULL,
  space_id INT UNSIGNED NOT NULL,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_account_space (account_id, space_id),
  CONSTRAINT fk_basket_account FOREIGN KEY (account_id) REFERENCES account(id) ON DELETE CASCADE,
  CONSTRAINT fk_basket_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
);

CREATE TABLE saves (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id INT UNSIGNED NOT NULL,
  space_id INT UNSIGNED NOT NULL,
  title VARCHAR(140) NOT NULL DEFAULT 'Draft Stand',
  layout_json JSON NOT NULL,
  validation_errors_json JSON NULL,
  is_valid TINYINT(1) NOT NULL DEFAULT 0,
  is_public TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_saves_account FOREIGN KEY (account_id) REFERENCES account(id) ON DELETE CASCADE,
  CONSTRAINT fk_saves_space FOREIGN KEY (space_id) REFERENCES spaces(id) ON DELETE CASCADE
);
