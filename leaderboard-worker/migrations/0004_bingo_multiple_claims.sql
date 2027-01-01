CREATE TABLE bingo_claims_v4 (
  id TEXT PRIMARY KEY NOT NULL,
  room_code TEXT NOT NULL REFERENCES bingo_rooms(code) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES bingo_players(player_id) ON DELETE CASCADE,
  line_key TEXT,
  line_label TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(room_code, player_id, line_key)
);

INSERT INTO bingo_claims_v4 (id, room_code, player_id, line_key, line_label, created_at)
SELECT id, room_code, player_id,
  CASE
    WHEN line_label LIKE 'row %' THEN 'row:' || substr(line_label, 5)
    WHEN line_label LIKE 'column %' THEN 'column:' || substr(line_label, 8)
    ELSE NULL
  END,
  line_label,
  created_at
FROM bingo_claims;

DROP TABLE bingo_claims;
ALTER TABLE bingo_claims_v4 RENAME TO bingo_claims;
CREATE INDEX bingo_claims_room_time ON bingo_claims(room_code, created_at);
