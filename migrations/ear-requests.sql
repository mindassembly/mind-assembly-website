CREATE TABLE IF NOT EXISTS ear_requests (
  id TEXT PRIMARY KEY,
  nickname TEXT,
  reply_email TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('Voice', 'Live text')),
  consent_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
