-- Live Score & Ball-by-Ball state in Cloudflare D1 (100k writes/day, 5M reads/day free)
CREATE TABLE IF NOT EXISTS live_scores (
  match_id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ipl_live_score_tables (
  match_id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
