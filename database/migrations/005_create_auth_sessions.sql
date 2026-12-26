-- Migration: 005_create_auth_sessions.sql
-- Database : healthbridge_db (MySQL 8.0, InnoDB, utf8mb4 / utf8mb4_0900_ai_ci)
-- Purpose  : Store hashed refresh-token sessions for rotation, revocation,
--            and reuse detection.
-- Status   : CREATED ONLY — DO NOT EXECUTE WITHOUT REVIEW.

CREATE TABLE IF NOT EXISTS auth_sessions (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    refresh_token_hash CHAR(64) NOT NULL,
    token_family_id CHAR(36) NOT NULL,
    user_agent VARCHAR(500) DEFAULT NULL,
    ip_address VARCHAR(45) DEFAULT NULL,
    expires_at DATETIME NOT NULL,
    last_used_at DATETIME DEFAULT NULL,
    revoked_at DATETIME DEFAULT NULL,
    revoked_reason VARCHAR(100) DEFAULT NULL,
    replaced_by_session_id INT DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_auth_sessions_token_hash (refresh_token_hash),
    KEY idx_auth_sessions_user_active (user_id, revoked_at, expires_at),
    KEY idx_auth_sessions_family (token_family_id),
    KEY idx_auth_sessions_expires_at (expires_at),
    KEY idx_auth_sessions_replaced_by (replaced_by_session_id),

    CONSTRAINT fk_auth_sessions_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_auth_sessions_replaced_by
        FOREIGN KEY (replaced_by_session_id) REFERENCES auth_sessions (id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
