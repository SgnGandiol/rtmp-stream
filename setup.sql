-- Créer la base de données
CREATE DATABASE IF NOT EXISTS rtmp_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rtmp_manager;

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) UNIQUE,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  role ENUM('user', 'moderator', 'admin') DEFAULT 'user',
  open_id VARCHAR(150) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_open_id (open_id)
);

-- Table des flux RTMP
CREATE TABLE IF NOT EXISTS streams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  stream_key VARCHAR(100) UNIQUE NOT NULL,
  user_id INT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  rtmp_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_stream_key (stream_key)
);

-- Table de l'historique des flux
CREATE TABLE IF NOT EXISTS stream_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  stream_id INT NOT NULL,
  event_type VARCHAR(100),
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (stream_id) REFERENCES streams(id) ON DELETE CASCADE,
  INDEX idx_stream_id (stream_id),
  INDEX idx_created_at (created_at)
);

-- Table des invitations
CREATE TABLE IF NOT EXISTS invitations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  token VARCHAR(100) UNIQUE NOT NULL,
  role ENUM('user', 'moderator', 'admin') DEFAULT 'user',
  expires_at TIMESTAMP,
  accepted_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_token (token),
  INDEX idx_email (email)
);

-- Créer l'utilisateur MySQL
CREATE USER IF NOT EXISTS 'rtmp_user'@'localhost' IDENTIFIED BY 'MySecurePassword123';
GRANT ALL PRIVILEGES ON rtmp_manager.* TO 'rtmp_user'@'localhost';
FLUSH PRIVILEGES;
