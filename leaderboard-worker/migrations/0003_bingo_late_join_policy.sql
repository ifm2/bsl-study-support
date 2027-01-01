ALTER TABLE bingo_rooms
  ADD COLUMN late_join_policy TEXT NOT NULL DEFAULT 'all'
  CHECK (late_join_policy IN ('all', 'half', 'none'));

ALTER TABLE bingo_players
  ADD COLUMN joined_after_start INTEGER NOT NULL DEFAULT 0
  CHECK (joined_after_start IN (0, 1));
