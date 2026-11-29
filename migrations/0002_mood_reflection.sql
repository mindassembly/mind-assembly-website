CREATE TABLE mood_accounts (
  owner TEXT PRIMARY KEY,
  paused INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0,1)),
  cadence TEXT NOT NULL DEFAULT 'daily' CHECK (cadence IN ('daily','weekly'))
);
CREATE TABLE mood_sessions (
  token_hash TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX mood_sessions_owner ON mood_sessions(owner);
CREATE TABLE mood_entries (
  owner TEXT NOT NULL REFERENCES mood_accounts(owner) ON DELETE CASCADE,
  day TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner, day)
);
