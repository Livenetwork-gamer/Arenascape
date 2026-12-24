// ArenaScape API — Cloudflare Worker + D1
// No secrets in this file. The D1 database is bound as `DB` in wrangler.toml.
// Deploy: see README.md in the repo root ("Backend deploy" section).
//
// Endpoints:
//   GET    /health
//   GET    /fighters                         list all fighters
//   POST   /fighters                         create a fighter
//   GET    /fighters/:id                     get one fighter
//   PUT    /fighters/:id                     replace/update a fighter
//   POST   /fights                           record an arena fight + log entry
//   POST   /arena/fight  { fighterId, opponentName }  server-run arena bout
//   GET    /pvp/opponents?fighterId=         names a fighter has PvP'd (scout list)
//   GET    /leaderboard                      rank board (rating desc, fame desc)
//   GET    /pvp/random-opponent?fighterId=   random matchmaking (query version)
//   POST   /pvp/matchmake  { fighterId }     random matchmaking (POST version)
//   POST   /pvp/result     { winnerId, loserId }  record a PvP result on BOTH fighters
//   POST   /pvp/bot-fight  { fighterId }  server-generated bot duel (v2.0.3)
//   GET    /raids?clanTag=                   active raid + latest for a clan (v2.5.0)
//   POST   /raids          { fighterId, bossId }  start a clan raid (500g fee)
//   POST   /raids/:id/hit  { fighterId }     server-rolled raid hit
//   POST   /accounts       { username, passHash }  create an account
//   POST   /accounts/login { username, passHash }  verify credentials

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json' }, CORS)
  });
}
// Fields with dedicated columns. Anything else on a fighter object
// (turnCapBonus, enchants, potions, buffs, prestige, gildedUntil, and any
// future additions) is stored as JSON in the `extra` column and merged
// back on read, so the full fighter JSON round-trips.
const KNOWN_KEYS = new Set([
  'id', 'name', 'charClass', 'faction', 'description', 'level', 'xp', 'gold',
  'fame', 'rating', 'hp', 'maxHp', 'attack', 'strength', 'defense', 'turns',
  'lastTurnAt', 'inventory', 'equipped', 'clanName', 'clanTag', 'atInn',
  'wins', 'losses', 'pvpWins', 'pvpLosses', 'createdAt'
]);
function extractExtras(f) {
  const extra = {};
  for (const k of Object.keys(f || {})) {
    if (!KNOWN_KEYS.has(k)) extra[k] = f[k];
  }
  return extra;
}
function rowToFighter(r) {
  if (!r) return null;
  let extra = {};
  try { extra = JSON.parse(r.extra || '{}') || {}; } catch (e) { extra = {}; }
  if (typeof extra !== 'object' || Array.isArray(extra)) extra = {};
  // Known columns are assigned after extras so they always win on collision.
  return Object.assign({}, extra, {
    id: r.id, name: r.name, charClass: r.char_class, faction: r.faction,
    description: r.description || '', level: r.level, xp: r.xp, gold: r.gold,
    fame: r.fame, rating: r.rating, hp: r.hp, maxHp: r.max_hp,
    attack: r.attack, strength: r.strength, defense: r.defense,
    turns: r.turns, lastTurnAt: r.last_turn_at || 0,
    inventory: JSON.parse(r.inventory || '[]'),
    equipped: JSON.parse(r.equipped || '{}'),
    clanName: r.clan_name, clanTag: r.clan_tag, atInn: Boolean(r.at_inn),
    wins: r.wins, losses: r.losses, pvpWins: r.pvp_wins, pvpLosses: r.pvp_losses,
    createdAt: r.created_at
  });
}
async function getFighter(env, id) {
  const r = await env.DB.prepare('SELECT * FROM fighters WHERE id = ?').bind(id).first();
  return rowToFighter(r);
}
async function upsertFighter(env, f) {
  await env.DB.prepare(
    `INSERT INTO fighters (id,name,char_class,faction,description,level,xp,gold,fame,rating,hp,max_hp,attack,strength,defense,turns,last_turn_at,inventory,equipped,clan_name,clan_tag,at_inn,wins,losses,pvp_wins,pvp_losses,extra)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name,char_class=excluded.char_class,faction=excluded.faction,description=excluded.description,level=excluded.level,xp=excluded.xp,gold=excluded.gold,fame=excluded.fame,rating=excluded.rating,hp=excluded.hp,max_hp=excluded.max_hp,attack=excluded.attack,strength=excluded.strength,defense=excluded.defense,turns=excluded.turns,last_turn_at=excluded.last_turn_at,inventory=excluded.inventory,equipped=excluded.equipped,clan_name=excluded.clan_name,clan_tag=excluded.clan_tag,at_inn=excluded.at_inn,wins=excluded.wins,losses=excluded.losses,pvp_wins=excluded.pvp_wins,pvp_losses=excluded.pvp_losses,extra=excluded.extra`
  ).bind(
    f.id, f.name, f.charClass || 'knight', f.faction || 'ember', f.description || '',
    f.level | 0, f.xp | 0, f.gold | 0, f.fame | 0, f.rating == null ? 1000 : f.rating | 0,
    f.hp | 0, f.maxHp | 0, f.attack | 0, f.strength | 0, f.defense | 0,
    f.turns == null ? 12 : f.turns | 0, f.lastTurnAt || 0,
    JSON.stringify(f.inventory || []), JSON.stringify(f.equipped || {}),
    f.clanName || null, f.clanTag || null, f.atInn ? 1 : 0,
    f.wins | 0, f.losses | 0, f.pvpWins | 0, f.pvpLosses | 0,
    JSON.stringify(extractExtras(f))
  ).run();
  return getFighter(env, f.id);
}
function eloCalc(a, b, aWon) {
  const expected = 1 / (1 + Math.pow(10, (b - a) / 400));
  return Math.round(a + 32 * ((aWon ? 1 : 0) - expected));
}
// --- Anti-forgery guards (v1.8.3) ---
// Arena combat is simulated in the browser, so the server verifies that a
// fighter's fame/wins never outgrow the fights actually recorded in the
// log. Each accepted save stamps a watermark (extra._srv) with the fame /
// total wins the server has verified and when; a later save may only add
// what fights logged since that watermark could have earned.
const ARENA_FAME = {
  'Pit-Rat Pell': 5, 'Brawlin’ Bram': 8, 'Sister Needle': 12, 'Captain Rook': 18,
  'The Pale Duelist': 25, 'Og the Mountain': 35, 'Lady Vex': 50, 'The Arena Champion': 90,
  'Ironjaw Ogre': 40, 'Thornback Mauler': 65, 'Storm Herald Kael': 100,
  'Dread Knight Morvain': 163, 'Ancient Wyrm Ssyth': 625, 'Ragnok, the Pit God': 1019,
  'Father Time': 200
};
// Designed as unbeatable walls — a recorded "win" against either is forged.
const UNBEATABLE = new Set(['Ancient Wyrm Ssyth', 'Ragnok, the Pit God']);
const PVP_WIN_FAME = 6;
function nowStamp() { return new Date().toISOString().slice(0, 19).replace('T', ' '); }
function totalWins(f) { return (f.wins | 0) + (f.pvpWins | 0); }
async function getBan(env, kind, value) {
  if (!value) return null;
  const r = await env.DB.prepare('SELECT note FROM bans WHERE kind = ? AND value = ? COLLATE NOCASE').bind(kind, value).first();
  return r ? (r.note || 'Hack detected') : null;
}
async function recordIp(env, fighterId, ip) {
  if (!fighterId || !ip) return;
  await env.DB.prepare(
    `INSERT INTO fighter_ips (fighter_id, ip, updated_at) VALUES (?,?,datetime('now'))
     ON CONFLICT(fighter_id) DO UPDATE SET ip = excluded.ip, updated_at = excluded.updated_at`
  ).bind(fighterId, ip).run();
}
async function earnedSince(env, fighterId, since) {
  const { results } = await env.DB.prepare(
    'SELECT type, opponent FROM fights WHERE fighter_id = ? AND won = 1 AND created_at > ?'
  ).bind(fighterId, since).all();
  let fame = 0, wins = 0;
  for (const r of results || []) {
    wins += 1;
    fame += r.type === 'pvp' ? PVP_WIN_FAME : (ARENA_FAME[r.opponent] || 0);
  }
  return { fame, wins };
}
// --- Server-authoritative arena combat (v2.0.0) ---
// Ported from js/game.js EXACTLY — same OPPONENTS / SHOP data, same
// simulateFight math, same reward pipeline (fatigue taper with fame never
// tapered, buffs, prestige multiplier, level-ups) — so in remote mode the
// server, not the browser, decides arena outcomes and applies them.
const SRV_MAX_TURNS = 12;
const SRV_TURN_REGEN_MS = 5 * 60 * 1000; // 1 turn every 5 minutes
const SRV_FATIGUE_RESET_MS = 4 * 60 * 60 * 1000; // 4 hours
const SRV_OPPONENTS = [
  { name: 'Pit-Rat Pell', level: 1, hp: 12, attack: 3, strength: 3, defense: 1, gold: 25, xp: 30, fame: 5 },
  { name: 'Brawlin’ Bram', level: 2, hp: 18, attack: 4, strength: 4, defense: 2, gold: 35, xp: 45, fame: 8 },
  { name: 'Sister Needle', level: 3, hp: 24, attack: 6, strength: 5, defense: 3, gold: 50, xp: 65, fame: 12 },
  { name: 'Captain Rook', level: 4, hp: 32, attack: 7, strength: 7, defense: 4, gold: 70, xp: 90, fame: 18 },
  { name: 'The Pale Duelist', level: 5, hp: 40, attack: 9, strength: 8, defense: 5, gold: 95, xp: 120, fame: 25 },
  { name: 'Og the Mountain', level: 6, hp: 55, attack: 10, strength: 11, defense: 6, gold: 130, xp: 160, fame: 35 },
  { name: 'Lady Vex', level: 8, hp: 68, attack: 13, strength: 12, defense: 8, gold: 180, xp: 220, fame: 50 },
  { name: 'The Arena Champion', level: 10, hp: 90, attack: 16, strength: 15, defense: 10, gold: 300, xp: 350, fame: 90 },
  { name: 'Ironjaw Ogre', level: 6, hp: 110, attack: 14, strength: 13, defense: 7, gold: 150, xp: 190, fame: 40, turns: 2 },
  { name: 'Thornback Mauler', level: 9, hp: 160, attack: 18, strength: 17, defense: 10, gold: 240, xp: 300, fame: 65, turns: 2 },
  { name: 'Storm Herald Kael', level: 13, hp: 275, attack: 35, strength: 33, defense: 18, gold: 375, xp: 475, fame: 100, turns: 3 },
  { name: 'Dread Knight Morvain', level: 16, hp: 400, attack: 45, strength: 43, defense: 25, gold: 600, xp: 750, fame: 163, turns: 3 },
  { name: 'Ancient Wyrm Ssyth', level: 22, hp: 1719, attack: 219, strength: 206, defense: 113, gold: 2344, xp: 2969, fame: 625, turns: 5 },
  { name: 'Ragnok, the Pit God', level: 28, hp: 2500, attack: 281, strength: 269, defense: 156, gold: 3750, xp: 4688, fame: 1019, turns: 5 },
  // EVENT (v2.5.1): Father Time — identical stats and window constants
  // to js/game.js. BEATABLE by design: deliberately NOT in UNBEATABLE.
  { name: 'Father Time', level: 18, hp: 520, attack: 46, strength: 45, defense: 24, gold: 800, xp: 1000, fame: 200, turns: 5, event: { start: '2026-12-25T13:00:00Z', end: '2027-01-03T05:00:00Z' } }
];
/* --- Timed event state (v2.5.1) — mirrors js/game.js eventState ---
   Pure: callers pass the timestamp. The /arena/fight gate below is the
   authoritative window check (server clock, not the player's). */
function srvEventState(opp, nowMs) {
  if (!opp || !opp.event) return 'live';
  const start = Date.parse(opp.event.start), end = Date.parse(opp.event.end);
  return nowMs < start ? 'upcoming' : nowMs < end ? 'live' : 'ended';
}
const SRV_SHOP = [
  { id: 'training-sword', name: 'Training Sword', slot: 'weapon', price: 30, bonus: { attack: 1 } },
  { id: 'iron-sword', name: 'Iron Sword', slot: 'weapon', price: 90, bonus: { attack: 3 } },
  { id: 'steel-longsword', name: 'Steel Longsword', slot: 'weapon', price: 220, bonus: { attack: 5, strength: 1 } },
  { id: 'champions-blade', name: 'Champion’s Blade', slot: 'weapon', price: 520, bonus: { attack: 8, strength: 3 } },
  { id: 'padded-armor', name: 'Padded Armor', slot: 'armor', price: 30, bonus: { defense: 1 } },
  { id: 'chainmail', name: 'Chainmail', slot: 'armor', price: 100, bonus: { defense: 3 } },
  { id: 'plate-armor', name: 'Plate Armor', slot: 'armor', price: 260, bonus: { defense: 6 } },
  { id: 'dragonscale', name: 'Dragonscale Armor', slot: 'armor', price: 600, bonus: { defense: 9, hp: 10 } },
  { id: 'power-amulet', name: 'Amulet of Power', slot: 'amulet', price: 150, bonus: { strength: 3 } },
  { id: 'giants-belt', name: 'Giant’s Belt', slot: 'amulet', price: 200, bonus: { hp: 15 } },
  { id: 'swift-boots', name: 'Swift Boots', slot: 'boots', price: 120, bonus: { attack: 2, defense: 1 } },
  { id: 'titans-grips', name: 'Titan’s Grips', slot: 'amulet', price: 420, bonus: { strength: 5, attack: 2 } },
  { id: 'heralds-striders', name: 'Herald’s Striders', slot: 'boots', price: 1600, bonus: { attack: 9, defense: 7 }, legendary: true },
  { id: 'stormherald-plate', name: 'Stormherald Plate', slot: 'armor', price: 2400, bonus: { defense: 15, hp: 30 }, legendary: true },
  { id: 'wyrmfang-blade', name: 'Wyrmfang Blade', slot: 'weapon', price: 2500, bonus: { attack: 18, strength: 8 }, legendary: true },
  { id: 'heart-of-the-wyrm', name: 'Heart of the Wyrm', slot: 'amulet', price: 3000, bonus: { strength: 16, hp: 50 }, legendary: true },
  { id: 'aegis-of-the-pit-god', name: 'Aegis of the Pit God', slot: 'armor', price: 4800, bonus: { defense: 24, hp: 70 }, legendary: true },
  { id: 'godslayer', name: 'Godslayer', slot: 'weapon', price: 5000, bonus: { attack: 28, strength: 16 }, legendary: true },
  // Event-exclusive (v2.5.1): Father Time's 10% event drop only. The
  // eventOnly flag keeps it out of the generic drop pools and bot gear
  // rolls (the client applies the same exclusions to its own pools);
  // it is in the table so instance stats resolve like any other item.
  { id: 'new-year-stash', name: 'New Year’s Stash', slot: 'amulet', price: 3000, bonus: { strength: 15, hp: 45 }, legendary: true, eventOnly: true }
];
/* --- Skills (v2.5.0) — identical data + rules to js/game.js SKILLS --- */
const SRV_SKILLS = [
  { id: 'power-strike', name: 'Power Strike', unlock: { level: 2 }, cooldown: 3 },
  { id: 'poison-blade', name: 'Poison Blade', unlock: { level: 3 }, cooldown: 4 },
  { id: 'shield-wall', name: 'Shield Wall', unlock: { level: 3, classId: 'knight', classLevel: 2 }, cooldown: 5 },
  { id: 'second-wind', name: 'Second Wind', unlock: { level: 4 }, cooldown: 6 },
  { id: 'arcane-surge', name: 'Arcane Surge', unlock: { level: 4, classId: 'battlemage', classLevel: 3 }, cooldown: 4 },
  { id: 'execute', name: 'Execute', unlock: { level: 5 }, cooldown: 3 },
  { id: 'bloodlust', name: 'Bloodlust', unlock: { level: 5, classId: 'duelist', classLevel: 4 }, cooldown: 6 },
  { id: 'sunder', name: 'Sunder', unlock: { level: 5 }, cooldown: 5 },
  { id: 'flurry', name: 'Flurry', unlock: { level: 6, classId: 'ranger', classLevel: 5 }, cooldown: 5 },
  { id: 'pommel-strike', name: 'Pommel Strike', unlock: { level: 6 }, cooldown: 6 },
  { id: 'leeching-blow', name: 'Leeching Blow', unlock: { level: 8 }, cooldown: 5 },
  { id: 'last-stand', name: 'Last Stand', unlock: { level: 9 }, cooldown: 6 }
];
function srvSkillById(id) { return SRV_SKILLS.find(s => s.id === id) || null; }
/* --- Item instances (v2.5.0) — identical rules to js/game.js --- */
const SRV_RARITIES = { common: true, rare: true, epic: true, legendary: true }; // known-rarity check for migration
function srvItemUid() { return 'i_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9); }
function srvShopItem(baseId) { return SRV_SHOP.find(i => i.id === baseId) || null; }
function srvBlankBonus() { return { atk: 0, str: 0, def: 0, hp: 0 }; }
function srvPrimaryBonusKey(item) {
  let best = null, bestVal = -1;
  Object.entries(item.bonus || {}).forEach(([k, v]) => { if (v > bestVal) { bestVal = v; best = k; } });
  return best;
}
function srvInstanceStats(inst) {
  const base = inst && srvShopItem(inst.baseId);
  if (!base) return null;
  const st = { attack: base.bonus.attack || 0, strength: base.bonus.strength || 0, defense: base.bonus.defense || 0, hp: base.bonus.hp || 0 };
  const b = inst.bonus || {};
  st.attack += b.atk || 0; st.strength += b.str || 0; st.defense += b.def || 0; st.hp += b.hp || 0;
  const ench = inst.enchant || 0;
  if (ench > 0) { const pk = srvPrimaryBonusKey(base); if (pk) st[pk] += ench; }
  return st;
}
function srvFindInstance(f, instanceId) { return (f.inventory || []).find(i => i && i.id === instanceId) || null; }
/* Pre-v2.5.0 gear migration — same algorithm as the client's
   migrateGear: shop-id strings become common instances 1:1, the legacy
   type-level enchant lands on the first instance of that base item,
   equipped slots are re-pointed at instance ids. Idempotent. */
function srvMigrateGear(f) {
  if (!Array.isArray(f.inventory)) f.inventory = [];
  if (!f.equipped || typeof f.equipped !== 'object') f.equipped = {};
  const oldEnchants = f.enchants || {};
  const enchantUsed = new Set();
  const byBase = {};
  const newInv = [];
  f.inventory.forEach(entry => {
    if (typeof entry === 'string') {
      const ench = enchantUsed.has(entry) ? 0 : (oldEnchants[entry] || 0);
      enchantUsed.add(entry);
      const inst = { id: srvItemUid(), baseId: entry, rarity: 'common', bonus: srvBlankBonus(), enchant: ench };
      newInv.push(inst); (byBase[entry] = byBase[entry] || []).push(inst);
    } else if (entry && typeof entry === 'object' && entry.baseId) {
      if (!entry.id) entry.id = srvItemUid();
      if (!entry.rarity || !SRV_RARITIES[entry.rarity]) entry.rarity = 'common';
      if (!entry.bonus || typeof entry.bonus !== 'object') entry.bonus = srvBlankBonus();
      if (entry.enchant == null) entry.enchant = 0;
      newInv.push(entry); (byBase[entry.baseId] = byBase[entry.baseId] || []).push(entry);
    }
  });
  f.inventory = newInv;
  const used = new Set();
  Object.keys(f.equipped).forEach(slot => {
    const v = f.equipped[slot];
    if (typeof v !== 'string') { delete f.equipped[slot]; return; }
    const byId = f.inventory.find(i => i.id === v);
    if (byId) { used.add(byId.id); return; }
    const cand = (byBase[v] || []).find(i => !used.has(i.id));
    if (cand) { f.equipped[slot] = cand.id; used.add(cand.id); return; }
    const ench = enchantUsed.has(v) ? 0 : (oldEnchants[v] || 0);
    enchantUsed.add(v);
    const inst = { id: srvItemUid(), baseId: v, rarity: 'common', bonus: srvBlankBonus(), enchant: ench };
    f.inventory.push(inst); used.add(inst.id); f.equipped[slot] = inst.id;
  });
  // v2.5.1: a New Year's Stash instance saved without its regen roll
  // gets the deterministic default of 10 (the client agrees).
  f.inventory.forEach(inst => {
    if (inst && inst.baseId === 'new-year-stash' && !(typeof inst.regen === 'number' && isFinite(inst.regen))) inst.regen = 10;
  });
  f.enchants = {};
  return f;
}
function srvNormalize(f) {
  if (!f) return f;
  if (f.turnCapBonus == null) f.turnCapBonus = 0;
  if (!f.enchants) f.enchants = {};
  if (!f.potions) f.potions = { draught: 0, tonic: 0, charm: 0 };
  if (!f.buffs) f.buffs = { xpFights: 0, goldDoubleNext: false, suiteFights: 0 };
  if (f.prestige == null) f.prestige = 0;
  if (f.gildedUntil == null) f.gildedUntil = 0;
  if (f.pinHash === undefined) f.pinHash = null;
  if (!f.fatigue) f.fatigue = {};
  if (f.owner === undefined) f.owner = null;
  // v2.5.0: skills/tactics/materials defaults (same rules as the client).
  if (!Array.isArray(f.skills)) f.skills = [];
  f.skills = f.skills.filter(id => srvSkillById(id));
  if (!Array.isArray(f.tactics)) f.tactics = [];
  f.tactics = f.tactics.filter(id => f.skills.includes(id));
  f.skills.forEach(id => { if (!f.tactics.includes(id)) f.tactics.push(id); });
  if (!f.materials || typeof f.materials !== 'object') f.materials = { scrap: 0, essence: 0, scale: 0 };
  ['scrap', 'essence', 'scale'].forEach(k => { if (typeof f.materials[k] !== 'number') f.materials[k] = 0; });
  srvMigrateGear(f);
  return f;
}
const SRV_WYRM_SET = ['wyrmfang-blade', 'heart-of-the-wyrm', 'stormherald-plate'];
function srvEffectiveStats(f) {
  const s = { attack: f.attack, strength: f.strength, defense: f.defense, maxHp: f.maxHp };
  const equippedBases = [];
  Object.values(f.equipped || {}).forEach(instanceId => {
    const inst = srvFindInstance(f, instanceId);
    if (!inst) return;
    const st = srvInstanceStats(inst);
    if (!st) return;
    s.attack += st.attack; s.strength += st.strength; s.defense += st.defense; s.maxHp += st.hp;
    equippedBases.push(inst.baseId);
  });
  if (SRV_WYRM_SET.every(id => equippedBases.includes(id))) { s.attack += 8; s.strength += 8; s.maxHp += 25; }
  return s;
}
function srvFatigueMult(count) { return count >= 10 ? 0.25 : count >= 6 ? 0.5 : count >= 3 ? 0.75 : 1; }
function srvFatigueInfo(f, opp) {
  if (!f || !f.fatigue) return { mult: 1, count: 0 };
  const fe = f.fatigue[opp.name];
  if (!fe || (Date.now() - (fe.last || 0)) > SRV_FATIGUE_RESET_MS) return { mult: 1, count: 0 };
  return { mult: srvFatigueMult(fe.count), count: fe.count };
}
function srvMaxTurnsFor(f) { return SRV_MAX_TURNS + (f.turnCapBonus || 0); }
function srvPrestigeMult(f) { return 1 + 0.1 * (f.prestige || 0); }
/* The New Year's Stash turn-regen roll (v2.5.1) — mirrors the client
   exactly: honored only while the stash is the equipped amulet,
   missing/invalid reads as 10, honored value clamped to 10-30 so a
   tampered save can't claim more. */
function srvInstanceRegenPct(inst) {
  if (!inst || inst.baseId !== 'new-year-stash') return 0;
  const v = typeof inst.regen === 'number' && isFinite(inst.regen) ? Math.round(inst.regen) : 10;
  return Math.min(30, Math.max(10, v));
}
function srvEquippedStashRegenPct(f) {
  const inst = f && f.equipped ? srvFindInstance(f, f.equipped.amulet) : null;
  return inst ? srvInstanceRegenPct(inst) : 0;
}
function srvTurnRegenIntervalMs(f) {
  const pct = srvEquippedStashRegenPct(f);
  return pct > 0 ? SRV_TURN_REGEN_MS / (1 + pct / 100) : SRV_TURN_REGEN_MS;
}
function srvRegenTurns(f) {
  if (!f) return;
  const cap = srvMaxTurnsFor(f);
  if (f.turns >= cap) { f.lastTurnAt = Date.now(); return; }
  const interval = srvTurnRegenIntervalMs(f);
  const elapsed = Date.now() - (f.lastTurnAt || Date.now());
  const gained = Math.floor(elapsed / interval);
  if (gained > 0) { f.turns = Math.min(cap, f.turns + gained); f.lastTurnAt = (f.lastTurnAt || Date.now()) + gained * interval; }
}
function srvGainXp(f, amount, log) {
  f.xp += amount;
  let need = f.level * 100;
  while (f.xp >= need) {
    f.xp -= need; f.level += 1; f.maxHp += 4; f.hp = srvEffectiveStats(f).maxHp; need = f.level * 100;
    if (log) log.push('⭐ LEVEL UP! ' + f.name + ' is now level ' + f.level + '. Max HP increased, fully healed.');
  }
}
// Same math as the client's simulateFight — mirrored line for line,
// including the v2.5.0 skill state (cooldowns, poison, buffs, defense
// debuffs, stun). A combatant with no skills fights exactly as before:
// hit = ATK roll vs DEF; damage = STR x (0.5-1.5) - 35% DEF, min 1;
// attacker strikes first; 200-round cap.
function srvMakeCombatant(name, stats, hp, maxHp, fighter) {
  return {
    name, stats, hp, maxHp,
    tactics: fighter && Array.isArray(fighter.tactics) ? fighter.tactics.slice() : [],
    skills: fighter && Array.isArray(fighter.skills) ? fighter.skills : [],
    level: fighter ? (fighter.level || 1) : 1, charClass: fighter ? fighter.charClass : null,
    cds: {}, poisonDmg: 0, poisonRounds: 0, defBuff: 0, defBuffRounds: 0,
    atkBuff: 0, strBuff: 0, buffRounds: 0, defDown: 0, defDownRounds: 0, stunned: false
  };
}
function srvCAtk(c) { return c.stats.attack + (c.buffRounds > 0 ? c.atkBuff : 0); }
function srvCStr(c) { return c.stats.strength + (c.buffRounds > 0 ? c.strBuff : 0); }
function srvCDef(c) { return Math.max(0, (c.stats.defense || 0) + (c.defBuffRounds > 0 ? c.defBuff : 0) - (c.defDownRounds > 0 ? c.defDown : 0)); }
function srvPickSkill(c, foe) {
  for (const id of c.tactics) {
    if (!c.skills.includes(id)) continue;
    const sk = srvSkillById(id); if (!sk) continue;
    if ((c.cds[id] || 0) > 0) continue;
    const need = (sk.unlock.classId && c.charClass === sk.unlock.classId) ? sk.unlock.classLevel : sk.unlock.level;
    if (c.level < need) continue;
    if (sk.id === 'second-wind' && !(c.hp < c.maxHp * 0.5)) continue;
    if (sk.id === 'execute' && !(foe.hp < foe.maxHp * 0.3)) continue;
    if (sk.id === 'last-stand' && !(c.hp < c.maxHp * 0.25)) continue;
    return sk;
  }
  return null;
}
function srvStrike(att, def, log, round, opts) {
  const mult = (opts && opts.mult) || 1;
  const dDef = srvCDef(def) * ((opts && opts.defScale) || 1);
  if (Math.random() * 20 + srvCAtk(att) > Math.random() * 20 + dDef) {
    const base = Math.max(1, Math.round(srvCStr(att) * (0.5 + Math.random()) - dDef * 0.35));
    const dmg = Math.max(1, Math.round(base * mult));
    def.hp -= dmg;
    log.push('Round ' + round + ': ' + att.name + ' hits for ' + dmg + '. (' + Math.max(0, def.hp) + ' HP left)');
    return { hit: true, dmg };
  }
  log.push('Round ' + round + ': ' + att.name + ' misses.');
  return { hit: false, dmg: 0 };
}
function srvTakeTurn(att, def, log, round) {
  if (att.poisonRounds > 0) {
    att.hp -= att.poisonDmg;
    att.poisonRounds--;
    log.push('☠️ ' + att.name + ' takes ' + att.poisonDmg + ' poison damage. (' + Math.max(0, att.hp) + ' HP left)');
    if (att.hp <= 0) return;
  }
  if (att.stunned) { att.stunned = false; log.push('💫 ' + att.name + ' is stunned and cannot attack!'); return; }
  const sk = srvPickSkill(att, def);
  if (!sk) { srvStrike(att, def, log, round, null); return; }
  att.cds[sk.id] = sk.cooldown;
  log.push('Round ' + round + ': ⚡ ' + att.name + ' uses ' + sk.name + '!');
  switch (sk.id) {
    case 'power-strike': srvStrike(att, def, log, round, { mult: 2 }); break;
    case 'execute': srvStrike(att, def, log, round, { mult: 1.75 }); break;
    case 'last-stand': srvStrike(att, def, log, round, { mult: 2.5 }); break;
    case 'arcane-surge': srvStrike(att, def, log, round, { defScale: 0.5 }); break;
    case 'flurry':
      srvStrike(att, def, log, round, { mult: 0.6 });
      if (def.hp > 0) srvStrike(att, def, log, round, { mult: 0.6 });
      break;
    case 'poison-blade': {
      const r = srvStrike(att, def, log, round, null);
      if (r.hit && def.hp > 0) { def.poisonDmg = Math.max(2, Math.round(srvCStr(att) * 0.2)); def.poisonRounds = 3; log.push('☠️ ' + def.name + ' is poisoned (' + def.poisonDmg + ' damage/round for 3 rounds)!'); }
      break;
    }
    case 'sunder': {
      const r = srvStrike(att, def, log, round, null);
      if (r.hit && def.hp > 0) { def.defDown = 4; def.defDownRounds = 3; log.push('🔨 ' + def.name + '’s armor is sundered (-4 DEF for 3 rounds)!'); }
      break;
    }
    case 'leeching-blow': {
      const r = srvStrike(att, def, log, round, null);
      if (r.hit && r.dmg > 0) { const heal = Math.min(Math.floor(r.dmg / 2), att.maxHp - att.hp); if (heal > 0) { att.hp += heal; log.push('🩸 ' + att.name + ' leeches ' + heal + ' HP. (' + att.hp + ' HP left)'); } }
      break;
    }
    case 'pommel-strike': {
      const r = srvStrike(att, def, log, round, { mult: 0.5 });
      if (r.hit && def.hp > 0) { def.stunned = true; log.push('💫 ' + def.name + ' is stunned!'); }
      break;
    }
    case 'second-wind': {
      const heal = Math.min(Math.round(att.maxHp * 0.25), att.maxHp - att.hp);
      att.hp += heal;
      log.push('💚 ' + att.name + ' catches a Second Wind and recovers ' + heal + ' HP. (' + att.hp + ' HP left)');
      break;
    }
    case 'shield-wall': att.defBuff = 8; att.defBuffRounds = 2; log.push('🛡️ ' + att.name + ' raises a Shield Wall (+8 DEF for 2 rounds).'); break;
    case 'bloodlust': att.atkBuff = 6; att.strBuff = 6; att.buffRounds = 3; log.push('🔥 ' + att.name + ' gives in to Bloodlust (+6 ATK, +6 STR for 3 rounds).'); break;
    default: srvStrike(att, def, log, round, null);
  }
}
function srvEndRound(c) {
  Object.keys(c.cds).forEach(k => { if (c.cds[k] > 0) c.cds[k]--; });
  if (c.defBuffRounds > 0) c.defBuffRounds--;
  if (c.buffRounds > 0) c.buffRounds--;
  if (c.defDownRounds > 0) c.defDownRounds--;
}
function srvSimulateFight(attacker, defender, defenderIsPlayer) {
  const aS = srvEffectiveStats(attacker);
  const dS = defenderIsPlayer ? srvEffectiveStats(defender) : defender;
  const A = srvMakeCombatant(attacker.name, aS, attacker.hp, aS.maxHp, attacker);
  const D = srvMakeCombatant(defender.name, dS, defender.hp, defenderIsPlayer ? dS.maxHp : defender.hp, defenderIsPlayer ? defender : null);
  const log = [];
  log.push('⚔️ ' + attacker.name + ' (HP ' + A.hp + ') vs ' + defender.name + ' (HP ' + D.hp + ')');
  let round = 0;
  while (A.hp > 0 && D.hp > 0 && round < 200) {
    round++;
    srvTakeTurn(A, D, log, round);
    if (D.hp > 0 && A.hp > 0) srvTakeTurn(D, A, log, round);
    srvEndRound(A); srvEndRound(D);
  }
  const won = D.hp <= 0 && A.hp > 0;
  return { won, attackerHpLeft: Math.max(0, A.hp), defenderHpLeft: Math.max(0, D.hp), rounds: round, log };
}
/* --- Arena drops (v2.5.0) — mirrored from js/game.js --- */
function srvOpponentTier(opp) { const t = opp.turns || 1; return t >= 5 ? 'raid' : t === 3 ? 'boss' : t === 2 ? 'elite' : 'normal'; }
function srvRollRarityBonus(base, rarity) {
  const bonus = srvBlankBonus();
  if (!base || !rarity || rarity === 'common') return bonus;
  const total = rarity === 'rare' ? srvRandInt(1, 2) : rarity === 'epic' ? srvRandInt(3, 5) : srvRandInt(6, 9);
  const keys = [];
  if (base.bonus.attack) keys.push('atk');
  if (base.bonus.strength) keys.push('str');
  if (base.bonus.defense) keys.push('def');
  keys.push('hp');
  for (let i = 0; i < total; i++) { const k = srvPick(keys); if (k === 'hp') bonus.hp += 5; else bonus[k] += 1; }
  return bonus;
}
function srvMakeInstance(baseId, rarity) {
  const base = srvShopItem(baseId);
  const r = rarity && SRV_RARITIES[rarity] ? rarity : 'common';
  return { id: srvItemUid(), baseId, rarity: r, bonus: srvRollRarityBonus(base, r), enchant: 0 };
}
function srvWeightedRarity(table) {
  let total = 0; table.forEach(([, w]) => { total += w; });
  let roll = Math.random() * total;
  for (const [r, w] of table) { roll -= w; if (roll <= 0) return r; }
  return table[table.length - 1][0];
}
function srvRollDropGear(tier) {
  let pool, table;
  if (tier === 'elite') { pool = SRV_SHOP.filter(i => !i.legendary && !i.eventOnly); table = [['common', 50], ['rare', 35], ['epic', 15]]; }
  else if (tier === 'boss') { pool = SRV_SHOP.filter(i => !i.eventOnly); table = [['common', 30], ['rare', 40], ['epic', 25], ['legendary', 5]]; }
  else { pool = SRV_SHOP.filter(i => !i.eventOnly); table = [['rare', 30], ['epic', 40], ['legendary', 30]]; }
  const item = srvPick(pool);
  return srvMakeInstance(item.id, srvWeightedRarity(table));
}
function srvRollDrops(opp) {
  const mats = { scrap: 0, essence: 0, scale: 0 };
  let gear = null, stash = null;
  // Father Time (v2.5.1): his own event branch, keyed by name and
  // checked FIRST — never the generic 5-turn raid branch below. One
  // 20% roll for a single random material, plus an independent 10%
  // roll for the New Year's Stash. Mirrors the client's rollDrops.
  if (opp.name === 'Father Time') {
    if (Math.random() < 0.20) mats[srvPick(['scrap', 'essence', 'scale'])] = 1;
    if (Math.random() < 0.10) { stash = srvMakeInstance('new-year-stash', 'legendary'); stash.regen = srvRandInt(10, 30); }
    return { materials: mats, gear, stash };
  }
  const tier = srvOpponentTier(opp);
  if (tier === 'elite') { mats.scrap = srvRandInt(1, 2); if (Math.random() < 0.15) gear = srvRollDropGear(tier); }
  else if (tier === 'boss') { mats.essence = srvRandInt(1, 2); if (Math.random() < 0.30) gear = srvRollDropGear(tier); }
  else if (tier === 'raid') { mats.scale = 1; mats.essence = srvRandInt(1, 2); if (Math.random() < 0.50) gear = srvRollDropGear(tier); }
  return { materials: mats, gear, stash };
}
const SRV_MATERIAL_NAMES = { scrap: '⚙️ Scrap', essence: '🔮 Essence', scale: '🐉 Wyrm Scale' };
function srvInstanceLabel(inst) {
  const base = inst && srvShopItem(inst.baseId);
  if (!base) return 'Unknown item';
  const rname = inst.rarity && inst.rarity !== 'common' ? inst.rarity.charAt(0).toUpperCase() + inst.rarity.slice(1) + ' ' : '';
  return (base.legendary ? '🌟 ' : '') + rname + base.name + (inst.enchant ? ' +' + inst.enchant : '');
}
function srvBonusText(bonus) {
  const b = bonus || {};
  const parts = [];
  if (b.atk) parts.push('+' + b.atk + ' ATK');
  if (b.str) parts.push('+' + b.str + ' STR');
  if (b.def) parts.push('+' + b.def + ' DEF');
  if (b.hp) parts.push('+' + b.hp + ' HP');
  return parts.join(', ');
}
function srvApplyDrops(f, opp, log) {
  srvNormalize(f);
  const drops = srvRollDrops(opp);
  ['scrap', 'essence', 'scale'].forEach(k => {
    if (drops.materials[k] > 0) { f.materials[k] += drops.materials[k]; log.push('🎁 Loot: +' + drops.materials[k] + ' ' + SRV_MATERIAL_NAMES[k] + '.'); }
  });
  if (drops.gear) {
    f.inventory.push(drops.gear);
    const bt = srvBonusText(drops.gear.bonus);
    log.push('🎁 Loot drop: ' + srvInstanceLabel(drops.gear) + (bt ? ' (' + bt + ')' : '') + ' — added to your inventory!');
  }
  if (drops.stash) {
    f.inventory.push(drops.stash);
    const pct = srvInstanceRegenPct(drops.stash);
    log.push('🎆 EVENT DROP! ' + srvInstanceLabel(drops.stash) + ' — ⏱ turns regenerate ' + pct + '% faster while equipped!' + (pct >= 30 ? ' 🎉 MAX ROLL!' : ''));
  }
  return drops;
}

// Random matchmaking: eligible = not the requester, not resting at the Inn,
// HP > 0. Prefer fighters near the requester's level/rating: sort by
// closeness, take the nearer half, then pick randomly inside that pool so
// matches feel fair but are not deterministic.
async function pickRandomOpponent(env, me) {
  const { results } = await env.DB.prepare(
    'SELECT * FROM fighters WHERE id != ? AND at_inn = 0 AND hp > 0'
  ).bind(me.id).all();
  const pool = (results || []).map(rowToFighter);
  if (!pool.length) return null;
  pool.sort((a, b) =>
    (Math.abs(a.level - me.level) + Math.abs(a.rating - me.rating) / 100) -
    (Math.abs(b.level - me.level) + Math.abs(b.rating - me.rating) / 100));
  const near = pool.slice(0, Math.max(1, Math.ceil(pool.length / 2)));
  return near[Math.floor(Math.random() * near.length)];
}

// --- Random PvP bots (v2.0.3) ---
// Server-generated, server-rolled, ephemeral opponents for the PvP tab:
// built on the spot for one duel and NEVER inserted into the fighters
// table (no Lobby card, no Hall of Fame entry, no scout-list profile).
// Rewards match a human duel (+6 fame / +25 gold; -10 gold on a loss)
// except rating, which moves at HALF the normal Elo delta (Michael's
// decision, Dec 21, 2026). Generation mirrors js/game.js generateBot.
const SRV_CLASSES = [
  { id: 'knight', bonus: { defense: 2, attack: 1 } },
  { id: 'duelist', bonus: { attack: 3 } },
  { id: 'ranger', bonus: { attack: 2, defense: 1, hp: 5 } },
  { id: 'battlemage', bonus: { strength: 2, attack: 1 } }
];
const SRV_FACTIONS = ['ember', 'azure', 'verdant', 'obsidian'];
const SRV_BOT_NAMES = ['Kaelith', 'Brannock', 'Sylvaris', 'Durnan', 'Vexanna', 'Thorgil', 'Miressa', 'Fenwick', 'Isolde', 'Rurik', 'Tamsin', 'Gorath', 'Elowen', 'Perrin', 'Sable', 'Haldor', 'Nyssa', 'Corvin', 'Alba', 'Wystan'];
function srvPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function srvRandInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
function srvVary(v) { return Math.max(1, Math.round(v * (0.85 + Math.random() * 0.3))); }
function isBotOpponentName(name) { return typeof name === 'string' && (name.startsWith('🤖') || name.includes('(Bot)')); }
// One item for a slot, weighted toward the price a fighter of this level
// could plausibly afford; legendaries only via a small high-level roll.
function srvRollBotItem(slot, level) {
  const inSlot = SRV_SHOP.filter(i => i.slot === slot && !i.eventOnly);
  if (level >= 12 && Math.random() < 0.10) {
    const legs = inSlot.filter(i => i.legendary);
    if (legs.length) return srvPick(legs);
  }
  const center = 40 + 55 * level;
  const pool = inSlot.filter(i => !i.legendary && i.price <= center * 4);
  let total = 0;
  const weights = pool.map(i => { const w = 1 / (1 + Math.abs(Math.log(i.price / center))); total += w; return w; });
  let roll = Math.random() * total;
  for (let j = 0; j < pool.length; j++) { roll -= weights[j]; if (roll <= 0) return pool[j]; }
  return pool[pool.length - 1];
}
// 0-3 skills a bot of this level could plausibly have equipped: drawn
// from the skills unlocked at its level/class, tactics = equip order.
function srvRollBotSkills(botLike) {
  const pool = SRV_SKILLS.filter(sk => (botLike.level || 1) >= ((sk.unlock.classId && botLike.charClass === sk.unlock.classId) ? sk.unlock.classLevel : sk.unlock.level));
  const out = [];
  const n = Math.min(pool.length, srvRandInt(0, 3));
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t; }
  for (let i = 0; i < n; i++) out.push(shuffled[i].id);
  return out;
}
function srvGenerateBot(challenger) {
  const level = Math.max(3, (challenger.level | 0) + srvRandInt(-3, 3));
  const cls = srvPick(SRV_CLASSES);
  const b = cls.bonus || {};
  // Base stats the way a real fighter of this level would have them:
  // creation bases + class bonus, +4 max HP per level-up (srvGainXp),
  // and a training growth pool (~3 stat points per level) scattered
  // across ATK/STR/DEF — then +-15% variance per stat.
  let attack = 5 + (b.attack || 0), strength = 5 + (b.strength || 0), defense = 5 + (b.defense || 0);
  let maxHp = 20 + (b.hp || 0) + 4 * (level - 1);
  let poolPts = 3 * (level - 1);
  while (poolPts-- > 0) {
    const k = srvRandInt(0, 2);
    if (k === 0) attack++; else if (k === 1) strength++; else defense++;
  }
  attack = srvVary(attack); strength = srvVary(strength); defense = srvVary(defense); maxHp = srvVary(maxHp);
  const equipped = {}, inventory = [];
  const maxEnch = level < 8 ? 0 : Math.min(5, Math.floor((level - 6) / 3));
  ['weapon', 'armor', 'amulet', 'boots'].forEach(slot => {
    const item = srvRollBotItem(slot, level);
    const inst = { id: srvItemUid(), baseId: item.id, rarity: 'common', bonus: srvBlankBonus(), enchant: 0 };
    if (maxEnch > 0 && Math.random() < 0.4) inst.enchant = srvRandInt(1, maxEnch);
    equipped[slot] = inst.id; inventory.push(inst);
  });
  const bot = {
    id: 'bot', name: '🤖 ' + srvPick(SRV_BOT_NAMES) + ' (Bot)',
    charClass: cls.id, faction: srvPick(SRV_FACTIONS), description: '',
    level, xp: 0, gold: 0, fame: 0,
    rating: Math.max(100, (challenger.rating | 0) + srvRandInt(-120, 120)),
    hp: maxHp, maxHp, attack, strength, defense,
    turns: 0, lastTurnAt: 0, inventory, equipped,
    clanName: null, clanTag: null, atInn: false,
    skills: [], tactics: [], materials: { scrap: 0, essence: 0, scale: 0 },
    wins: 0, losses: 0, pvpWins: 0, pvpLosses: 0,
    turnCapBonus: 0, enchants: {}, potions: { draught: 0, tonic: 0, charm: 0 },
    buffs: { xpFights: 0, goldDoubleNext: false, suiteFights: 0 },
    prestige: 0, gildedUntil: 0, fatigue: {}, owner: null
  };
  bot.skills = srvRollBotSkills(bot);
  bot.tactics = bot.skills.slice();
  // The sim reads a player-defender's CURRENT hp; bots enter at their
  // geared max HP, like the old stat-block conversion did.
  bot.hp = srvEffectiveStats(bot).maxHp;
  return bot;
}
// Public view of a bot for the client's recap card: identity, effective
// (gear-included) stats, and gear names.
function srvBotView(bot) {
  const eff = srvEffectiveStats(bot);
  return {
    name: bot.name, charClass: bot.charClass, faction: bot.faction,
    level: bot.level, rating: bot.rating,
    hp: eff.maxHp, attack: eff.attack, strength: eff.strength, defense: eff.defense,
    gear: Object.entries(bot.equipped || {}).map(([slot, instanceId]) => {
      const inst = srvFindInstance(bot, instanceId);
      const item = inst ? srvShopItem(inst.baseId) : null;
      return item ? { slot, name: item.name, rarity: inst.rarity || 'common' } : null;
    }).filter(Boolean),
    skills: (bot.tactics || []).map(id => { const sk = srvSkillById(id); return sk ? sk.name : null; }).filter(Boolean)
  };
}

/* --- Clan raids (v2.5.0) ---
   Shared-HP clan bosses, fully server-authoritative: the server rolls
   every hit from the fighter's stored record; clients never report
   damage. Boss stats mirror the arena raid bosses (DEF for the hit
   rolls, ATK/STR for the one hit back). Kill rewards — 5000g, 300 fame,
   6 Wyrm Scales — split by each contributor's damage share and are
   credited into stored records here (with the _srv fame watermark
   advanced by the credited fame, so later client saves still verify). */
const RAID_BOSSES = {
  ssyth: { id: 'ssyth', name: 'Ssyth, the World-Wyrm', maxHp: 60000, attack: 219, strength: 206, defense: 113 },
  ragnok: { id: 'ragnok', name: 'Ragnok, Herald of the Pit', maxHp: 90000, attack: 281, strength: 269, defense: 156 }
};
const RAID_FEE = 500;
const RAID_DURATION_MS = 72 * 60 * 60 * 1000;
const RAID_REWARDS = { gold: 5000, fame: 300, scale: 6 };
function raidRowToView(r) {
  if (!r) return null;
  let contributors = {};
  try { contributors = JSON.parse(r.contributors || '{}') || {}; } catch (e) { contributors = {}; }
  if (typeof contributors !== 'object' || Array.isArray(contributors)) contributors = {};
  return { id: r.id, clanTag: r.clan_tag, bossId: r.boss_id, bossName: r.boss_name, maxHp: r.max_hp, hp: r.hp, startedAt: r.started_at, endsAt: r.ends_at, contributors, status: r.status };
}
async function expireRaidIfNeeded(env, row) {
  if (row && row.status === 'active' && Date.now() > Date.parse(row.ends_at)) {
    await env.DB.prepare('UPDATE raids SET status = ? WHERE id = ?').bind('expired', row.id).run();
    row.status = 'expired';
  }
  return row;
}
async function clanRaids(env, clanTag) {
  const { results } = await env.DB.prepare('SELECT * FROM raids WHERE clan_tag = ? ORDER BY started_at DESC').bind(clanTag).all();
  const rows = results || [];
  for (const r of rows) await expireRaidIfNeeded(env, r);
  return rows;
}
function raidHitDamage(f, boss) {
  const eff = srvEffectiveStats(f);
  let total = 0;
  for (let i = 0; i < 5; i++) {
    if (Math.random() * 20 + eff.attack > Math.random() * 20 + boss.defense) {
      total += Math.max(1, Math.round(eff.strength * (0.5 + Math.random()) - boss.defense * 0.35));
    }
  }
  return total;
}
function raidBossDamage(f, boss) {
  const eff = srvEffectiveStats(f);
  if (Math.random() * 20 + boss.attack > Math.random() * 20 + eff.defense) {
    return Math.max(1, Math.round(boss.strength * (0.5 + Math.random()) - eff.defense * 0.35));
  }
  return 0;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';
    try {
      if (path === '/health') return json({ ok: true, game: 'ArenaScape' });
      const clientIp = request.headers.get('CF-Connecting-IP') || '';
      if (clientIp && path !== '/banned') {
        const ipBan = await getBan(env, 'ip', clientIp);
        if (ipBan) return json({ error: ipBan }, 403);
      }
      if (path === '/banned' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT fighter_id, name, owner, fame, wins, losses, prestige, level, reason, banned_at FROM banned_players ORDER BY banned_at DESC').all();
        return json(results || []);
      }

      if (path === '/fighters' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM fighters ORDER BY rating DESC, fame DESC').all();
        return json((results || []).map(rowToFighter));
      }
      if (path === '/fighters' && request.method === 'POST') {
        const body = await request.json();
        if (!body.name) return json({ error: 'name is required' }, 400);
        const nameBan = await getBan(env, 'name', body.name);
        if (nameBan) return json({ error: nameBan }, 403);
        if (!body.id) body.id = 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        if (body.rating == null) body.rating = 1000;
        srvNormalize(body); // instance-shaped gear + v2.5.0 fields from the start
        // New fighters start clean: no pre-loaded records.
        body.fame = Math.min(body.fame | 0, 25);
        body.wins = Math.min(body.wins | 0, 2);
        body.pvpWins = Math.min(body.pvpWins | 0, 2);
        body._srv = { fame: body.fame, wins: totalWins(body), at: nowStamp() };
        const createdFighter = await upsertFighter(env, body);
        await recordIp(env, createdFighter.id, clientIp);
        return json(createdFighter, 201);
      }
      const m = path.match(/^\/fighters\/(.+)$/);
      if (m && request.method === 'GET') {
        const f = await getFighter(env, decodeURIComponent(m[1]));
        return f ? json(f) : json({ error: 'fighter not found' }, 404);
      }
      if (m && request.method === 'PUT') {
        const body = await request.json();
        body.id = decodeURIComponent(m[1]);
        const stored = await getFighter(env, body.id);
        if (!stored) {
          // PUT-create follows the same clean-start rules as POST.
          body.fame = Math.min(body.fame | 0, 25);
          body.wins = Math.min(body.wins | 0, 2);
          body.pvpWins = Math.min(body.pvpWins | 0, 2);
          body._srv = { fame: body.fame, wins: totalWins(body), at: nowStamp() };
          const putCreated = await upsertFighter(env, body);
          await recordIp(env, putCreated.id, clientIp);
          return json(putCreated);
        }
        const wm = stored._srv;
        if (wm && typeof wm.fame === 'number' && typeof wm.wins === 'number' && wm.at) {
          const earned = await earnedSince(env, body.id, wm.at);
          if (totalWins(body) > wm.wins + earned.wins + 2) {
            return json({ error: 'Save rejected: win total exceeds fights recorded on the server.' }, 409);
          }
          if ((body.fame | 0) > wm.fame + earned.fame + 25) {
            return json({ error: 'Save rejected: fame exceeds what recorded fights could have earned.' }, 409);
          }
          // The watermark advances ONLY by what the log proves was earned,
          // so the small tolerance above can never compound save over save.
          body._srv = { fame: wm.fame + earned.fame, wins: wm.wins + earned.wins, at: nowStamp() };
          const wmSaved = await upsertFighter(env, body);
          await recordIp(env, wmSaved.id, clientIp);
          return json(wmSaved);
        }
        // First save after the guard shipped: grandfather the stored record
        // as the verified baseline.
        body._srv = { fame: body.fame | 0, wins: totalWins(body), at: nowStamp() };
        const putSaved = await upsertFighter(env, body);
        await recordIp(env, putSaved.id, clientIp);
        return json(putSaved);
      }

      if (path === '/fights' && request.method === 'POST') {
        const b = await request.json();
        if (!b.fighterId) return json({ error: 'fighterId is required' }, 400);
        const fighter = await getFighter(env, b.fighterId);
        if (!fighter) return json({ error: 'fighter not found' }, 404);
        const last = await env.DB.prepare('SELECT created_at FROM fights WHERE fighter_id = ? ORDER BY id DESC LIMIT 1').bind(b.fighterId).first();
        if (last && Date.now() - Date.parse(String(last.created_at).replace(' ', 'T') + 'Z') < 1000) {
          return json({ error: 'Too fast: fights are limited to one per second per fighter.' }, 429);
        }
        if ((b.type || 'arena') === 'arena' && b.won && UNBEATABLE.has(b.opponent || '')) {
          return json({ error: 'Result rejected: that opponent cannot be beaten.' }, 403);
        }
        await env.DB.prepare('INSERT INTO fights (fighter_id,type,opponent,won,text) VALUES (?,?,?,?,?)')
          .bind(b.fighterId, b.type || 'arena', b.opponent || '', b.won ? 1 : 0, b.text || '').run();
        await recordIp(env, b.fighterId, clientIp);
        return json({ ok: true }, 201);
      }

      if (path === '/arena/fight' && request.method === 'POST') {
        const b = await request.json();
        if (!b.fighterId) return json({ error: 'fighterId is required' }, 400);
        if (!b.opponentName) return json({ error: 'opponentName is required' }, 400);
        const fighter = await getFighter(env, b.fighterId);
        if (!fighter) return json({ error: 'fighter not found' }, 404);
        const nameBan = await getBan(env, 'name', fighter.name);
        if (nameBan) return json({ error: nameBan }, 403);
        const opp = SRV_OPPONENTS.find(o => o.name === b.opponentName);
        if (!opp) return json({ error: 'Unknown opponent.' }, 400);
        // Timed event gate (v2.5.1): Father Time can only be fought
        // inside his window — the server clock decides, not the
        // player's. He is NOT in UNBEATABLE: inside the window a win
        // is a real win and pays out normally.
        if (opp.event) {
          const evState = srvEventState(opp, Date.now());
          if (evState === 'upcoming') return json({ error: 'Father Time has not arrived yet — the event starts Dec 25, 2026 at 8:00 AM Eastern.' }, 400);
          if (evState === 'ended') return json({ error: 'The Father Time event has ended.' }, 400);
        }
        srvNormalize(fighter);
        if (fighter.atInn) return json({ error: 'You are checked in at the Red Dragon Inn — check out to fight.' }, 400);
        if (fighter.hp <= 0) return json({ error: 'You are knocked out — rest at the Red Dragon Inn first.' }, 400);
        srvRegenTurns(fighter);
        const cost = opp.turns || 1;
        if (fighter.turns < cost) return json({ error: 'Not enough turns (' + fighter.turns + '/' + cost + '). Turns regenerate 1 every 5 minutes, or rest at the Inn.' }, 400);
        // Second-resolution timestamps make a millisecond comparison leaky,
        // so check for any fight row inside the last ~2 seconds directly.
        const recent = await env.DB.prepare("SELECT id FROM fights WHERE fighter_id = ? AND created_at > datetime('now','-2 seconds') LIMIT 1").bind(fighter.id).first();
        if (recent) {
          return json({ error: 'Too fast: fights are limited to one per second per fighter.' }, 429);
        }
        // Server rolls the bout and applies the full client reward pipeline.
        fighter.turns -= cost;
        const r = srvSimulateFight(fighter, opp);
        const log = r.log.slice();
        fighter.hp = r.attackerHpLeft;
        if (r.won) {
          fighter.wins++;
          // Diminishing returns (v1.6.0): gold & XP taper per opponent,
          // fame never does — identical to the client's arenaFight.
          const fe = srvFatigueInfo(fighter, opp);
          let g = Math.round(opp.gold * fe.mult), x = Math.round(opp.xp * fe.mult);
          fighter.fatigue[opp.name] = { count: fe.count + 1, last: Date.now() };
          const notes = [];
          if (fe.mult < 1) notes.push('🌾 Diminishing returns: ' + opp.name + ' is farmed out — gold & XP at ' + Math.round(fe.mult * 100) + '% (win #' + (fe.count + 1) + ' in the recent window; resets after 4h away).');
          if (fighter.buffs.goldDoubleNext) { g *= 2; fighter.buffs.goldDoubleNext = false; notes.push('✨ Golden Charm doubled the gold!'); }
          if (fighter.buffs.suiteFights > 0) { g = Math.round(g * 1.25); x = Math.round(x * 1.25); fighter.buffs.suiteFights--; notes.push('🛋️ Luxury Suite bonus: +25% gold & XP.'); }
          if (fighter.buffs.xpFights > 0) { x = Math.round(x * 1.5); fighter.buffs.xpFights--; notes.push('🧪 XP Tonic: +50% XP.'); }
          const pm = srvPrestigeMult(fighter);
          if (pm > 1) { g = Math.round(g * pm); x = Math.round(x * pm); notes.push('👑 Prestige bonus applied (+' + Math.round(fighter.prestige * 10) + '%).'); }
          fighter.gold += g; fighter.fame += opp.fame;
          log.push('🏆 Victory! +' + g + ' gold, +' + opp.fame + ' fame, +' + x + ' XP.');
          notes.forEach(n => log.push(n));
          srvGainXp(fighter, x, log);
          srvApplyDrops(fighter, opp, log);
        } else { fighter.losses++; log.push('💀 Defeat. Heal at the Red Dragon Inn and try a weaker opponent.'); }
        await env.DB.prepare('INSERT INTO fights (fighter_id,type,opponent,won,text) VALUES (?,?,?,?,?)')
          .bind(fighter.id, 'arena', opp.name, r.won ? 1 : 0, (r.won ? 'Beat ' : 'Lost to ') + opp.name + ' in ' + r.rounds + ' rounds').run();
        // Advance the _srv watermark exactly like the PUT guard does: by
        // everything the log proves was earned since the old watermark.
        // (Second-resolution timestamps can tie with the row just inserted;
        // if earnedSince could not see this fight, credit it directly.)
        const wm = fighter._srv;
        if (wm && typeof wm.fame === 'number' && typeof wm.wins === 'number' && wm.at) {
          const earned = await earnedSince(env, fighter.id, wm.at);
          let ef = earned.fame, ew = earned.wins;
          const row = await env.DB.prepare('SELECT created_at FROM fights WHERE fighter_id = ? ORDER BY id DESC LIMIT 1').bind(fighter.id).first();
          const counted = row && String(row.created_at) > wm.at;
          if (!counted && r.won) { ef += ARENA_FAME[opp.name] || 0; ew += 1; }
          fighter._srv = { fame: wm.fame + ef, wins: wm.wins + ew, at: nowStamp() };
        } else {
          fighter._srv = { fame: fighter.fame | 0, wins: totalWins(fighter), at: nowStamp() };
        }
        const saved = await upsertFighter(env, fighter);
        await recordIp(env, fighter.id, clientIp);
        return json({ fighter: saved, won: r.won, rounds: r.rounds, log });
      }

      if (path === '/pvp/bot-fight' && request.method === 'POST') {
        const b = await request.json();
        if (!b.fighterId) return json({ error: 'fighterId is required' }, 400);
        const fighter = await getFighter(env, b.fighterId);
        if (!fighter) return json({ error: 'fighter not found' }, 404);
        const nameBan = await getBan(env, 'name', fighter.name);
        if (nameBan) return json({ error: nameBan }, 403);
        srvNormalize(fighter);
        if (fighter.atInn) return json({ error: 'You are checked in at the Red Dragon Inn — check out to fight.' }, 400);
        if (fighter.hp <= 0) return json({ error: 'You are knocked out — rest at the Red Dragon Inn first.' }, 400);
        if (fighter.level < 3) return json({ error: 'Fighters below level 3 are under new-fighter protection and cannot duel yet.' }, 400);
        srvRegenTurns(fighter);
        if (fighter.turns < 2) return json({ error: 'Not enough turns (' + fighter.turns + '/2). Turns regenerate 1 every 5 minutes, or rest at the Inn.' }, 400);
        // Same ~2-second fight-row floor as /arena/fight.
        const recent = await env.DB.prepare("SELECT id FROM fights WHERE fighter_id = ? AND created_at > datetime('now','-2 seconds') LIMIT 1").bind(fighter.id).first();
        if (recent) {
          return json({ error: 'Too fast: fights are limited to one per second per fighter.' }, 429);
        }
        // Generate the bot and roll the bout entirely server-side; the
        // bot exists only for this response and is never persisted. The
        // bot fights as a full player-defender, skills included.
        const bot = srvGenerateBot(fighter);
        const oldRating = fighter.rating | 0;
        fighter.turns -= 2;
        const r = srvSimulateFight(fighter, bot, true);
        const log = r.log.slice();
        fighter.hp = r.attackerHpLeft;
        // Rating: the SAME Elo delta /pvp/result computes for a human
        // duel against this bot's rating, halved (rounded) — win or loss.
        const fullDelta = eloCalc(oldRating, bot.rating, r.won) - oldRating;
        fighter.rating = oldRating + Math.round(fullDelta / 2);
        if (r.won) {
          fighter.pvpWins++; fighter.fame += 6; fighter.gold += 25;
          log.push('🏆 ' + fighter.name + ' wins the duel! +6 fame, +25 gold. Rating: ' + oldRating + ' → ' + fighter.rating + ' (half rating vs bots).');
        } else {
          fighter.pvpLosses++; fighter.gold = Math.max(0, fighter.gold - 10);
          log.push('💀 ' + bot.name + ' wins the duel! You lose 10 gold. Rating: ' + oldRating + ' → ' + fighter.rating + ' (half rating vs bots).');
        }
        await env.DB.prepare('INSERT INTO fights (fighter_id,type,opponent,won,text) VALUES (?,?,?,?,?)')
          .bind(fighter.id, 'pvp', bot.name, r.won ? 1 : 0, (r.won ? 'PvP win vs ' : 'PvP loss vs ') + bot.name + ' in ' + r.rounds + ' rounds').run();
        // Advance the _srv watermark exactly like /arena/fight does.
        const wm = fighter._srv;
        if (wm && typeof wm.fame === 'number' && typeof wm.wins === 'number' && wm.at) {
          const earned = await earnedSince(env, fighter.id, wm.at);
          let ef = earned.fame, ew = earned.wins;
          const row = await env.DB.prepare('SELECT created_at FROM fights WHERE fighter_id = ? ORDER BY id DESC LIMIT 1').bind(fighter.id).first();
          const counted = row && String(row.created_at) > wm.at;
          if (!counted && r.won) { ef += PVP_WIN_FAME; ew += 1; }
          fighter._srv = { fame: wm.fame + ef, wins: wm.wins + ew, at: nowStamp() };
        } else {
          fighter._srv = { fame: fighter.fame | 0, wins: totalWins(fighter), at: nowStamp() };
        }
        const saved = await upsertFighter(env, fighter);
        await recordIp(env, fighter.id, clientIp);
        return json({ fighter: saved, bot: srvBotView(bot), won: r.won, rounds: r.rounds, log });
      }

      if (path === '/raids' && request.method === 'GET') {
        const clanTag = url.searchParams.get('clanTag');
        if (!clanTag) return json({ error: 'clanTag query param is required' }, 400);
        const rows = await clanRaids(env, clanTag);
        const active = rows.find(r => r.status === 'active') || null;
        return json({ active: raidRowToView(active), latest: raidRowToView(rows[0] || null) });
      }
      if (path === '/raids' && request.method === 'POST') {
        const b = await request.json();
        if (!b.fighterId) return json({ error: 'fighterId is required' }, 400);
        const boss = RAID_BOSSES[b.bossId];
        if (!boss) return json({ error: 'Unknown raid boss.' }, 400);
        const fighter = await getFighter(env, b.fighterId);
        if (!fighter) return json({ error: 'fighter not found' }, 404);
        const nameBan = await getBan(env, 'name', fighter.name);
        if (nameBan) return json({ error: nameBan }, 403);
        srvNormalize(fighter);
        if (!fighter.clanTag) return json({ error: 'Your fighter is not in a clan — found one before summoning a raid.' }, 400);
        const rows = await clanRaids(env, fighter.clanTag);
        if (rows.some(r => r.status === 'active')) return json({ error: 'Your clan already has an active raid.' }, 409);
        if ((fighter.gold | 0) < RAID_FEE) return json({ error: 'Summoning a raid costs ' + RAID_FEE + ' gold — you have ' + (fighter.gold | 0) + '.' }, 400);
        fighter.gold -= RAID_FEE;
        const now = new Date();
        const raid = {
          id: 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
          clan_tag: fighter.clanTag, boss_id: boss.id, boss_name: boss.name,
          max_hp: boss.maxHp, hp: boss.maxHp,
          started_at: now.toISOString(), ends_at: new Date(now.getTime() + RAID_DURATION_MS).toISOString(),
          contributors: {}, status: 'active'
        };
        await env.DB.prepare('INSERT INTO raids (id, clan_tag, boss_id, boss_name, max_hp, hp, started_at, ends_at, contributors, status) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .bind(raid.id, raid.clan_tag, raid.boss_id, raid.boss_name, raid.max_hp, raid.hp, raid.started_at, raid.ends_at, JSON.stringify(raid.contributors), raid.status).run();
        const saved = await upsertFighter(env, fighter);
        await recordIp(env, fighter.id, clientIp);
        return json({ raid: raidRowToView(raid), fighter: saved }, 201);
      }
      const raidHitMatch = path.match(/^\/raids\/(.+)\/hit$/);
      if (raidHitMatch && request.method === 'POST') {
        const b = await request.json();
        if (!b.fighterId) return json({ error: 'fighterId is required' }, 400);
        const raidRow = await env.DB.prepare('SELECT * FROM raids WHERE id = ?').bind(decodeURIComponent(raidHitMatch[1])).first();
        if (!raidRow) return json({ error: 'raid not found' }, 404);
        const fighter = await getFighter(env, b.fighterId);
        if (!fighter) return json({ error: 'fighter not found' }, 404);
        const nameBan = await getBan(env, 'name', fighter.name);
        if (nameBan) return json({ error: nameBan }, 403);
        srvNormalize(fighter);
        await expireRaidIfNeeded(env, raidRow);
        if (raidRow.status === 'expired') return json({ error: 'This raid has expired — the boss slipped away.' }, 400);
        if (raidRow.status !== 'active') return json({ error: 'This raid is over.' }, 400);
        if (!fighter.clanTag || fighter.clanTag !== raidRow.clan_tag) return json({ error: 'Only fighters of clan [' + raidRow.clan_tag + '] can hit this raid boss.' }, 403);
        if (fighter.atInn) return json({ error: 'You are checked in at the Red Dragon Inn — check out to raid.' }, 400);
        if (fighter.hp <= 0) return json({ error: 'You are knocked out — rest at the Red Dragon Inn first.' }, 400);
        srvRegenTurns(fighter);
        if (fighter.turns < 1) return json({ error: 'Not enough turns (' + fighter.turns + '/1). Turns regenerate 1 every 5 minutes, or rest at the Inn.' }, 400);
        let contributors = {};
        try { contributors = JSON.parse(raidRow.contributors || '{}') || {}; } catch (e) { contributors = {}; }
        if (typeof contributors !== 'object' || Array.isArray(contributors)) contributors = {};
        const mine = contributors[fighter.id] || { name: fighter.name, damage: 0, lastHit: 0 };
        if (mine.lastHit && Date.now() - mine.lastHit < 2000) return json({ error: 'Too fast: raid hits are limited to one every 2 seconds.' }, 429);
        const boss = RAID_BOSSES[raidRow.boss_id];
        if (!boss) return json({ error: 'Unknown raid boss.' }, 400);
        fighter.turns -= 1;
        const dealt = Math.min(raidHitDamage(fighter, boss), raidRow.hp);
        const back = raidBossDamage(fighter, boss);
        fighter.hp = Math.max(0, fighter.hp - back);
        raidRow.hp -= dealt;
        mine.name = fighter.name; mine.damage += dealt; mine.lastHit = Date.now();
        contributors[fighter.id] = mine;
        let killed = false;
        let myRewards = null;
        if (raidRow.hp <= 0) {
          killed = true;
          raidRow.hp = 0; raidRow.status = 'dead';
          const total = Object.values(contributors).reduce((a, c) => a + (c.damage || 0), 0) || 1;
          // Credit every contributor's stored record. The hitter is
          // credited from the in-memory copy so this hit's HP/turn
          // changes survive; everyone else is reloaded and saved.
          for (const [fid, c] of Object.entries(contributors)) {
            const share = (c.damage || 0) / total;
            const goldShare = Math.floor(RAID_REWARDS.gold * share);
            const fameShare = Math.floor(RAID_REWARDS.fame * share);
            const scaleShare = Math.floor(RAID_REWARDS.scale * share);
            if (fid === fighter.id) {
              fighter.gold += goldShare; fighter.fame += fameShare; fighter.materials.scale += scaleShare;
              if (fighter._srv && typeof fighter._srv.fame === 'number') fighter._srv.fame += fameShare;
              myRewards = { gold: goldShare, fame: fameShare, scale: scaleShare };
            } else {
              const cf = await getFighter(env, fid);
              if (!cf) continue;
              srvNormalize(cf);
              cf.gold += goldShare; cf.fame += fameShare; cf.materials.scale += scaleShare;
              if (cf._srv && typeof cf._srv.fame === 'number') cf._srv.fame += fameShare;
              await upsertFighter(env, cf);
            }
          }
        }
        await env.DB.prepare('UPDATE raids SET hp = ?, contributors = ?, status = ? WHERE id = ?')
          .bind(raidRow.hp, JSON.stringify(contributors), raidRow.status, raidRow.id).run();
        const saved = await upsertFighter(env, fighter);
        await recordIp(env, fighter.id, clientIp);
        raidRow.contributors = JSON.stringify(contributors);
        return json({ raid: raidRowToView(raidRow), dealt, bossDamage: back, fighter: saved, killed, rewards: myRewards });
      }

      if (path === '/leaderboard' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM fighters ORDER BY rating DESC, fame DESC').all();
        return json((results || []).map(rowToFighter).map((f, i) => Object.assign({ rank: i + 1 }, f)));
      }

      if (path === '/pvp/opponents' && request.method === 'GET') {
        const fighterId = url.searchParams.get('fighterId');
        if (!fighterId) return json({ error: 'fighterId query param is required' }, 400);
        const me = await getFighter(env, fighterId);
        if (!me) return json({ error: 'fighter not found' }, 404);
        const { results } = await env.DB.prepare("SELECT DISTINCT opponent FROM fights WHERE fighter_id = ? AND type = 'pvp'").bind(fighterId).all();
        // Bot duels are logged too, but bots are not scoutable profiles.
        return json({ opponents: (results || []).map(r => r.opponent).filter(n => Boolean(n) && !isBotOpponentName(n)) });
      }
      if (path === '/pvp/random-opponent' && request.method === 'GET') {
        const fighterId = url.searchParams.get('fighterId');
        if (!fighterId) return json({ error: 'fighterId query param is required' }, 400);
        const me = await getFighter(env, fighterId);
        if (!me) return json({ error: 'fighter not found' }, 404);
        const opp = await pickRandomOpponent(env, me);
        return opp ? json({ fighter: opp }) : json({ fighter: null, message: 'No eligible opponent: everyone else is resting at the Inn, knocked out, or you are the only fighter.' });
      }
      if (path === '/pvp/matchmake' && request.method === 'POST') {
        const b = await request.json();
        if (!b.fighterId) return json({ error: 'fighterId is required' }, 400);
        const me = await getFighter(env, b.fighterId);
        if (!me) return json({ error: 'fighter not found' }, 404);
        const opp = await pickRandomOpponent(env, me);
        return opp ? json({ fighter: opp }) : json({ fighter: null, message: 'No eligible opponent available.' });
      }

      if (path === '/pvp/result' && request.method === 'POST') {
        const b = await request.json();
        if (!b.winnerId || !b.loserId || b.winnerId === b.loserId) return json({ error: 'winnerId and loserId (different fighters) are required' }, 400);
        const winner = await getFighter(env, b.winnerId);
        const loser = await getFighter(env, b.loserId);
        if (!winner || !loser) return json({ error: 'fighter not found' }, 404);
        // Server is authoritative: apply the result to BOTH fighters.
        const wRating = eloCalc(winner.rating, loser.rating, true);
        const lRating = eloCalc(loser.rating, winner.rating, false);
        winner.pvpWins += 1; winner.fame += 6; winner.gold += 25; winner.rating = wRating;
        loser.pvpLosses += 1; loser.gold = Math.max(0, loser.gold - 10); loser.rating = lRating;
        if (b.winnerHp != null) winner.hp = b.winnerHp | 0;
        if (b.loserHp != null) loser.hp = b.loserHp | 0;
        await upsertFighter(env, winner);
        await upsertFighter(env, loser);
        await env.DB.prepare('INSERT INTO fights (fighter_id,type,opponent,won,text) VALUES (?,?,?,?,?)')
          .bind(winner.id, 'pvp', loser.name, 1, 'PvP win vs ' + loser.name).run();
        await env.DB.prepare('INSERT INTO fights (fighter_id,type,opponent,won,text) VALUES (?,?,?,?,?)')
          .bind(loser.id, 'pvp', winner.name, 0, 'PvP loss vs ' + winner.name).run();
        return json({ winner: await getFighter(env, winner.id), loser: await getFighter(env, loser.id) });
      }

      if (path === '/accounts' && request.method === 'POST') {
        const b = await request.json();
        const username = typeof b.username === 'string' ? b.username : '';
        const passHash = typeof b.passHash === 'string' ? b.passHash : '';
        const userBan = await getBan(env, 'username', username);
        if (userBan) return json({ error: userBan }, 403);
        if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return json({ error: 'username must be 3-20 characters of letters, digits or underscore' }, 400);
        if (passHash.length < 6) return json({ error: 'passHash must be at least 6 characters' }, 400);
        const existing = await env.DB.prepare('SELECT username FROM accounts WHERE username = ? COLLATE NOCASE').bind(username).first();
        if (existing) return json({ error: 'Username taken' }, 409);
        await env.DB.prepare('INSERT INTO accounts (username, pass_hash, created_at) VALUES (?,?,?)')
          .bind(username, passHash, new Date().toISOString()).run();
        return json({ username }, 201);
      }
      if (path === '/accounts/login' && request.method === 'POST') {
        const b = await request.json();
        const username = typeof b.username === 'string' ? b.username : '';
        const passHash = typeof b.passHash === 'string' ? b.passHash : '';
        const row = await env.DB.prepare('SELECT username, pass_hash FROM accounts WHERE username = ? COLLATE NOCASE').bind(username).first();
        if (row && row.pass_hash === passHash) return json({ ok: true, username: row.username });
        return json({ error: 'Invalid username or password' }, 401);
      }

      return json({ error: 'not found', path }, 404);
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  }
};
