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

-- Ban enforcement (v1.8.4): kind is 'name' | 'username' | 'ip'; the note is
-- the message shown to the banned player (e.g. 'Hack detected').
CREATE TABLE IF NOT EXISTS bans (
  kind       TEXT NOT NULL,
  value      TEXT NOT NULL,
  note       TEXT NOT NULL DEFAULT 'Hack detected',
  created_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (kind, value)
);

-- The banned-players chart: who was banned, their final record, and why.
-- The live fighter row is deleted; this archive is what remains.
CREATE TABLE IF NOT EXISTS banned_players (
  fighter_id TEXT,
  name       TEXT NOT NULL,
  owner      TEXT,
  fame       INTEGER DEFAULT 0,
  wins       INTEGER DEFAULT 0,
  losses     INTEGER DEFAULT 0,
  prestige   INTEGER DEFAULT 0,
  level      INTEGER DEFAULT 0,
  reason     TEXT NOT NULL,
  snapshot   TEXT DEFAULT '{}',
  banned_at  TEXT DEFAULT (datetime('now'))
);

-- Last-seen connection per fighter, so a ban can target an IP once a
-- returning player touches the game.
CREATE TABLE IF NOT EXISTS fighter_ips (
  fighter_id TEXT PRIMARY KEY,
  ip         TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Clan raids (v2.5.0): one shared-HP boss per clan at a time.
-- contributors is a JSON object: fighterId -> { name, damage, lastHit }.
-- status is 'active' | 'dead' | 'expired' (expiry is applied lazily on
-- read/hit once ends_at passes; raids last 72 hours).
CREATE TABLE IF NOT EXISTS raids (
  id           TEXT PRIMARY KEY,
  clan_tag     TEXT NOT NULL,
  boss_id      TEXT NOT NULL,
  boss_name    TEXT NOT NULL,
  max_hp       INTEGER NOT NULL,
  hp           INTEGER NOT NULL,
  started_at   TEXT DEFAULT (datetime('now')),
  ends_at      TEXT NOT NULL,
  contributors TEXT NOT NULL DEFAULT '{}',
  status       TEXT NOT NULL DEFAULT 'active'
);

CREATE INDEX IF NOT EXISTS idx_raids_clan ON raids (clan_tag, status);
