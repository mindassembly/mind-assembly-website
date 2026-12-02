CREATE TABLE IF NOT EXISTS unanswered_questions (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  contributor_name TEXT,
  reply_email TEXT,
  interest TEXT NOT NULL CHECK (interest IN ('question', 'blog', 'brief')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'followed_up')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS unanswered_questions_recent ON unanswered_questions (created_at DESC, id DESC);
