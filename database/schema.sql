-- Schema for the Video Game Data Browser (CSCI 130, Week 13).
-- Run as a MySQL user allowed to create databases:
--   mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS gamesapp
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE gamesapp;

-- One row per game. `id` is the stable primary key used by all CRUD
-- operations (never the collection position shown in the UI).
CREATE TABLE IF NOT EXISTS games (
    id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    title        VARCHAR(100)    NOT NULL,
    genre        VARCHAR(40)     NOT NULL,
    platform     VARCHAR(40)     NOT NULL,
    release_year SMALLINT UNSIGNED NOT NULL,
    rating       DECIMAL(3,1)    NOT NULL,
    multiplayer  TINYINT(1)      NOT NULL DEFAULT 0,
    image        VARCHAR(255)    NOT NULL DEFAULT '',
    PRIMARY KEY (id),
    INDEX idx_genre (genre),
    INDEX idx_release_year (release_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
