-- APEX - E - SOLUTION — Cloudflare D1 (SQLite) schema
-- Apply with:
--   npx wrangler d1 execute apexesolutiondb --remote --file=./schema.sql
-- (Local dev:  npx wrangler d1 execute apexesolutiondb --local --file=./schema.sql)
-- This file is also copied as migrations/0001_init.sql for
-- `npx wrangler d1 migrations apply apexesolutiondb --remote`.
-- Seed data lives in seed.sql (run after this file).
-- Free tier only: Workers Free + D1 Free. No email or domain is invented here.

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------ site settings
-- One row per editable piece of site text. The Admin Panel "Settings" tab
-- reads/writes these rows; the public site reads them on every load.
-- admin_password_hash is empty until Aadil changes the password in Admin;
-- until then login checks the ADMIN_PASSWORD Cloudflare secret.
CREATE TABLE IF NOT EXISTS site_content (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- ------------------------------------------------------------------ services
-- The 40 Cyber Cafe / CSC services on the home page.
CREATE TABLE IF NOT EXISTS services (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon        TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------------ products
-- The Store products. price is NULL on purpose = "Price on WhatsApp".
-- No price was invented — Aadil fills real prices in from the Admin Panel.
-- available: 1 = Available (green), 0 = Out of Stock (red, WhatsApp Order off).
CREATE TABLE IF NOT EXISTS products (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  category   TEXT NOT NULL DEFAULT 'Stationery',
  detail     TEXT NOT NULL DEFAULT '',
  price      INTEGER,
  price_note TEXT NOT NULL DEFAULT 'Price on WhatsApp',
  image_url  TEXT NOT NULL DEFAULT '',
  available  INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------- news
-- Latest News and Updates: Vacancy / Exam / Sarkari Yojana only.
-- is_demo = 1 for the 3 demo examples. The first real item added (by Admin
-- or by the daily auto-news job) deletes all demo items automatically, so
-- visitors never see fake news. source_url is required, https only, on a
-- trusted official domain — enforced in src/news.js.
CREATE TABLE IF NOT EXISTS news (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL DEFAULT 'Vacancy',
  title       TEXT NOT NULL,
  date        TEXT NOT NULL DEFAULT '',
  summary     TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL DEFAULT '',
  source_url  TEXT NOT NULL DEFAULT '',
  is_demo     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------- news sources
-- Trusted RSS feeds the daily scheduled job may read. EMPTY by default.
-- Add a row only after verifying the RSS feed URL actually exists and the
-- host is a trusted official domain (.gov.in / .nic.in) or an aggregator
-- Aadil has approved. The scheduled job never invents a feed URL.
-- enabled: 1 = read daily, 0 = skip.
CREATE TABLE IF NOT EXISTS news_sources (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  feed_url   TEXT NOT NULL,
  category   TEXT NOT NULL DEFAULT 'Vacancy',
  enabled    INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
