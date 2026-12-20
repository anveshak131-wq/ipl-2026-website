-- Match Scorecards in Cloudflare D1 (eliminates N+1 KV list/get reads)
CREATE TABLE IF NOT EXISTS scorecards (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL,
  league TEXT NOT NULL DEFAULT 'ipl',
  draft INTEGER NOT NULL DEFAULT 1,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scorecards_match_id ON scorecards(match_id);
CREATE INDEX IF NOT EXISTS idx_scorecards_league_updated ON scorecards(league, updated_at DESC);
