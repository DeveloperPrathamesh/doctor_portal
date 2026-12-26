-- Migration: 006_create_phone_otp_logs.sql
-- Database : healthbridge_db (MySQL 8.0, InnoDB, utf8mb4 / utf8mb4_0900_ai_ci)
-- Purpose  : Log phone OTP codes for local development/testing & verification.
-- NOTE     : In production, replace plaintext otp_code with a SHA-256/HMAC hash
--            and deliver codes via an SMS provider (e.g., Twilio/MSG91).

CREATE TABLE IF NOT EXISTS phone_otp_logs (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT DEFAULT NULL,
    phone_number VARCHAR(20) NOT NULL,
    purpose ENUM('PHONE_VERIFICATION', 'PASSWORD_RESET', 'LOGIN') NOT NULL DEFAULT 'PHONE_VERIFICATION',
    otp_code CHAR(6) NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    expires_at DATETIME NOT NULL,
    is_used TINYINT(1) NOT NULL DEFAULT 0,
    verified_at DATETIME DEFAULT NULL,
    invalidated_at DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_phone_otp_lookup (user_id, purpose, verified_at, invalidated_at, expires_at),
    KEY idx_phone_otp_phone_created (phone_number, created_at),

    CONSTRAINT fk_phone_otp_logs_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
