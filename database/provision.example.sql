-- -------------------------------------------------------------------------
-- provision.example.sql — TEMPLATE for one-time database provisioning.
--
-- This committed template contains NO real credentials. To set up a fresh
-- clone:
--   1. Copy this file to database/provision.local.sql (gitignored).
--   2. Replace BOTH 'your-password-here' placeholders with a single strong
--      password, and set the same password in backend/config/config.local.php
--      (copied from config.local.example.php).
--   3. Run it as a privileged MySQL user (you type the root password into
--      your own terminal — it is never stored):
--          mysql -u root -p < database/provision.local.sql
--
-- Non-destructive: uses IF NOT EXISTS everywhere and never DROPs anything, so
-- an existing gamesapp database and its data are preserved. It creates a
-- dedicated least-privilege application user (SELECT/INSERT/UPDATE/DELETE
-- only — no DDL) and the games table. Data import is done afterwards by
-- `php database/migrate.php` (which connects as this app user).
-- -------------------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS gamesapp
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Dedicated least-privilege application user, scoped to localhost only.
CREATE USER IF NOT EXISTS 'gamesapp'@'localhost' IDENTIFIED BY 'your-password-here';
ALTER USER 'gamesapp'@'localhost' IDENTIFIED BY 'your-password-here';
GRANT SELECT, INSERT, UPDATE, DELETE ON gamesapp.* TO 'gamesapp'@'localhost';
FLUSH PRIVILEGES;

-- Schema (matches database/schema.sql). CREATE TABLE IF NOT EXISTS preserves
-- any existing rows.
USE gamesapp;
CREATE TABLE IF NOT EXISTS games (
    id           INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    title        VARCHAR(100)      NOT NULL,
    genre        VARCHAR(40)       NOT NULL,
    platform     VARCHAR(40)       NOT NULL,
    release_year SMALLINT UNSIGNED NOT NULL,
    rating       DECIMAL(3,1)      NOT NULL,
    multiplayer  TINYINT(1)        NOT NULL DEFAULT 0,
    image        VARCHAR(255)      NOT NULL DEFAULT '',
    PRIMARY KEY (id),
    INDEX idx_genre (genre),
    INDEX idx_release_year (release_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
