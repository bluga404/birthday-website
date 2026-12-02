CREATE TABLE IF NOT EXISTS wishes (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  submitted_at INTEGER NOT NULL,
  reviewed_at INTEGER
);

CREATE INDEX IF NOT EXISTS wishes_status_time ON wishes (status, submitted_at);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  website_thoughts TEXT NOT NULL,
  next_year_hopes TEXT NOT NULL,
  dream_or_gift_wish TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  placement TEXT NOT NULL CHECK (placement IN ('opening', 'monthly')),
  month INTEGER CHECK (month BETWEEN 1 AND 12),
  display_order INTEGER NOT NULL,
  object_key TEXT NOT NULL,
  caption TEXT,
  alt_text TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'image/webp'
);

CREATE UNIQUE INDEX IF NOT EXISTS monthly_photo_unique ON photos (month) WHERE placement = 'monthly';

CREATE TABLE IF NOT EXISTS site_content (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);

INSERT OR IGNORE INTO photos (id, placement, month, display_order, object_key, alt_text) VALUES
  ('hero-her-1', 'opening', NULL, 1, 'hero-her-1', 'First portrait of her'),
  ('hero-her-2', 'opening', NULL, 2, 'hero-her-2', 'Second portrait of her'),
  ('hero-together', 'opening', NULL, 3, 'hero-together', 'Portrait of the couple together'),
  ('month-01', 'monthly', 1, 1, 'month-01', 'January 2026 memory'),
  ('month-02', 'monthly', 2, 2, 'month-02', 'February 2026 memory'),
  ('month-03', 'monthly', 3, 3, 'month-03', 'March 2026 memory'),
  ('month-04', 'monthly', 4, 4, 'month-04', 'April 2026 memory'),
  ('month-05', 'monthly', 5, 5, 'month-05', 'May 2026 memory'),
  ('month-06', 'monthly', 6, 6, 'month-06', 'June 2026 memory'),
  ('month-07', 'monthly', 7, 7, 'month-07', 'July 2026 memory'),
  ('month-08', 'monthly', 8, 8, 'month-08', 'August 2026 memory'),
  ('month-09', 'monthly', 9, 9, 'month-09', 'September 2026 memory'),
  ('month-10', 'monthly', 10, 10, 'month-10', 'October 2026 memory'),
  ('month-11', 'monthly', 11, 11, 'month-11', 'November 2026 memory'),
  ('month-12', 'monthly', 12, 12, 'month-12', 'December 2026 memory');
