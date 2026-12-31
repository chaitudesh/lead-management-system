CREATE DATABASE IF NOT EXISTS lead_db CHARACTER SET utf8mb4;
USE lead_db;
CREATE TABLE users (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL, role ENUM('admin','user') NOT NULL DEFAULT 'user', is_active TINYINT(1) NOT NULL DEFAULT 1,
  api_token CHAR(64) NULL UNIQUE, token_expires_at DATETIME NULL);
CREATE TABLE lead_statuses (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50) NOT NULL UNIQUE, is_active TINYINT(1) NOT NULL DEFAULT 1);
CREATE TABLE leads (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, country_code VARCHAR(5) NOT NULL,
  phone VARCHAR(15) NOT NULL, status_id INT NOT NULL, created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_phone (country_code, phone), KEY idx_owner (created_by),
  FOREIGN KEY (status_id) REFERENCES lead_statuses(id), FOREIGN KEY (created_by) REFERENCES users(id));
CREATE TABLE lead_updates (id INT AUTO_INCREMENT PRIMARY KEY, lead_id INT NOT NULL, status_id INT NOT NULL, message TEXT NOT NULL,
  next_date DATE NULL, created_by INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  FOREIGN KEY (status_id) REFERENCES lead_statuses(id), FOREIGN KEY (created_by) REFERENCES users(id));
INSERT INTO lead_statuses (name) VALUES ('New'),('Contacted'),('Interested'),('Follow-up'),('Converted'),('Not Interested');
INSERT INTO users (name,email,password,role) VALUES ('Admin','admin@example.com','$2y$12$OxSrI.w/GxHTg31.JsHtveJgRpt7Q7loezRB7EqHoeI5w/eX5.Y3O','admin'),('Demo User','user@example.com','$2y$12$m1SA7tfXTJF7SSIh6xymt.GXG.Iu9JK4Ybd2vKYtLDFD3L10IUTje','user');
