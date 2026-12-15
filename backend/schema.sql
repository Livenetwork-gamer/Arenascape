-- ArenaScape — D1 schema
-- Apply with:  npx wrangler d1 execute arenascape-db --remote --file=./schema.sql
-- (run from the backend/ folder)

CREATE TABLE IF NOT EXISTS fighters (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  char_class  TEXT NOT NULL DEFAULT 'knight',
  faction     TEXT NOT NULL DEFAULT 'ember',
  description TEXT DEFAULT '',
  level       INTEGER NOT NULL DEFAULT 1,
  xp          INTEGER NOT NULL DEFAULT 0,
  gold        INTEGER NOT NULL DEFAULT 50,
  fame        INTEGER NOT NULL DEFAULT 0,
  rating      INTEGER NOT NULL DEFAULT 1000,
  hp          INTEGER NOT NULL DEFAULT 20,
  max_hp      INTEGER NOT NULL DEFAULT 20,
  attack      INTEGER NOT NULL DEFAULT 5,
  strength    INTEGER NOT NULL DEFAULT 5,
  defense     INTEGER NOT NULL DEFAULT 5,
  turns       INTEGER NOT NULL DEFAULT 12,
  last_turn_at INTEGER DEFAULT 0,
  inventory   TEXT NOT NULL DEFAULT '[]',   -- JSON array of item ids
  equipped    TEXT NOT NULL DEFAULT '{}',   -- JSON object slot -> item id
  clan_name   TEXT,
  clan_tag    TEXT,
  at_inn      INTEGER NOT NULL DEFAULT 0,   -- 1 = resting at Red Dragon Inn (PvP-protected)
  wins        INTEGER NOT NULL DEFAULT 0,
  losses      INTEGER NOT NULL DEFAULT 0,
  pvp_wins    INTEGER NOT NULL DEFAULT 0,
  pvp_losses  INTEGER NOT NULL DEFAULT 0,
  extra       TEXT NOT NULL DEFAULT '{}',   -- JSON object: any extra fighter fields (turnCapBonus, enchants, potions, buffs, prestige, gildedUntil, ...) round-trip here
  created_at  TEXT DEFAULT (datetime('now'))
);
-- Migration for databases created before the `extra` column existed
-- (run once; errors harmlessly with "duplicate column name" afterwards):
--   ALTER TABLE fighters ADD COLUMN extra TEXT NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_fighters_rating ON fighters (rating DESC, fame DESC);
CREATE INDEX IF NOT EXISTS idx_fighters_inn ON fighters (at_inn);

CREATE TABLE IF NOT EXISTS fights (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  fighter_id  TEXT NOT NULL,
  type        TEXT NOT NULL DEFAULT 'arena',  -- 'arena' | 'pvp'
  opponent    TEXT DEFAULT '',
  won         INTEGER NOT NULL DEFAULT 0,
  text        TEXT DEFAULT '',
  created_at  TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_fights_fighter ON fights (fighter_id, created_at DESC);

CREATE TABLE IF NOT EXISTS accounts (
  username   TEXT PRIMARY KEY,
  pass_hash  TEXT NOT NULL,
  created_at TEXT NOT NULL
);
