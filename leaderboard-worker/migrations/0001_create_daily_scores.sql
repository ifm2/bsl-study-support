CREATE TABLE IF NOT EXISTS daily_scores (
  id TEXT PRIMARY KEY NOT NULL,
  challenge_date TEXT NOT NULL,
  display_name TEXT NOT NULL CHECK(length(display_name) BETWEEN 1 AND 24),
  score REAL NOT NULL CHECK(score >= 0 AND score <= 6),
  correct_count INTEGER NOT NULL CHECK(correct_count >= 0 AND correct_count <= 6),
  total_count INTEGER NOT NULL CHECK(total_count = 6),
  browser_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(challenge_date, browser_hash)
);
CREATE INDEX IF NOT EXISTS daily_scores_public_rank
  ON daily_scores(challenge_date, score DESC, correct_count DESC, created_at ASC);
CREATE TABLE IF NOT EXISTS request_limits (
  ip_hash TEXT NOT NULL,
  window_bucket INTEGER NOT NULL,
  request_count INTEGER NOT NULL,
  PRIMARY KEY (ip_hash, window_bucket)
);
