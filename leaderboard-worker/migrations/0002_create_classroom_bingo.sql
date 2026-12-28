CREATE TABLE IF NOT EXISTS bingo_rooms (
  code TEXT PRIMARY KEY NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('words', 'numbers')),
  grid_size INTEGER NOT NULL CHECK (grid_size BETWEEN 3 AND 5),
  draw_order_json TEXT NOT NULL,
  draw_count INTEGER NOT NULL DEFAULT 0 CHECK (draw_count >= 0),
  host_token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS bingo_rooms_expiry ON bingo_rooms(expires_at);

CREATE TABLE IF NOT EXISTS bingo_players (
  player_id TEXT PRIMARY KEY NOT NULL,
  room_code TEXT NOT NULL REFERENCES bingo_rooms(code) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 24),
  card_json TEXT NOT NULL,
  player_token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS bingo_players_room ON bingo_players(room_code);

CREATE TABLE IF NOT EXISTS bingo_claims (
  id TEXT PRIMARY KEY NOT NULL,
  room_code TEXT NOT NULL REFERENCES bingo_rooms(code) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES bingo_players(player_id) ON DELETE CASCADE,
  line_label TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(room_code, player_id)
);
CREATE INDEX IF NOT EXISTS bingo_claims_room_time ON bingo_claims(room_code, created_at);
