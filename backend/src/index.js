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
  'Dread Knight Morvain': 163, 'Ancient Wyrm Ssyth': 625, 'Ragnok, the Pit God': 1019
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
  { name: 'Ragnok, the Pit God', level: 28, hp: 2500, attack: 281, strength: 269, defense: 156, gold: 3750, xp: 4688, fame: 1019, turns: 5 }
];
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
  { id: 'godslayer', name: 'Godslayer', slot: 'weapon', price: 5000, bonus: { attack: 28, strength: 16 }, legendary: true }
];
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
  return f;
}
function srvPrimaryBonusKey(item) {
  let best = null, bestVal = -1;
  Object.entries(item.bonus || {}).forEach(([k, v]) => { if (v > bestVal) { bestVal = v; best = k; } });
  return best;
}
function srvEffectiveStats(f) {
  const s = { attack: f.attack, strength: f.strength, defense: f.defense, maxHp: f.maxHp };
  Object.values(f.equipped || {}).forEach(itemId => {
    const item = SRV_SHOP.find(i => i.id === itemId);
    if (!item) return;
    if (item.bonus.attack) s.attack += item.bonus.attack;
    if (item.bonus.strength) s.strength += item.bonus.strength;
    if (item.bonus.defense) s.defense += item.bonus.defense;
    if (item.bonus.hp) s.maxHp += item.bonus.hp;
    const ench = (f.enchants && f.enchants[itemId]) || 0;
    if (ench > 0) {
      const pk = srvPrimaryBonusKey(item);
      if (pk === 'attack') s.attack += ench;
      else if (pk === 'strength') s.strength += ench;
      else if (pk === 'defense') s.defense += ench;
      else if (pk === 'hp') s.maxHp += ench;
    }
  });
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
function srvRegenTurns(f) {
  if (!f) return;
  const cap = srvMaxTurnsFor(f);
  if (f.turns >= cap) { f.lastTurnAt = Date.now(); return; }
  const elapsed = Date.now() - (f.lastTurnAt || Date.now());
  const gained = Math.floor(elapsed / SRV_TURN_REGEN_MS);
  if (gained > 0) { f.turns = Math.min(cap, f.turns + gained); f.lastTurnAt = Date.now(); }
}
function srvGainXp(f, amount, log) {
  f.xp += amount;
  let need = f.level * 100;
  while (f.xp >= need) {
    f.xp -= need; f.level += 1; f.maxHp += 4; f.hp = srvEffectiveStats(f).maxHp; need = f.level * 100;
    if (log) log.push('⭐ LEVEL UP! ' + f.name + ' is now level ' + f.level + '. Max HP increased, fully healed.');
  }
}
// Same math as the client's simulateFight with defenderIsPlayer = false:
// hit = ATK roll vs DEF; damage = STR x (0.5-1.5) - 35% DEF, min 1;
// attacker strikes first; 200-round cap.
function srvSimulateFight(attacker, defender) {
  const aS = srvEffectiveStats(attacker);
  const dS = defender;
  let aHp = attacker.hp, dHp = defender.hp;
  const log = [];
  log.push('⚔️ ' + attacker.name + ' (HP ' + aHp + ') vs ' + defender.name + ' (HP ' + dHp + ')');
  let round = 0;
  while (aHp > 0 && dHp > 0 && round < 200) {
    round++;
    // attacker strikes
    if (Math.random() * 20 + aS.attack > Math.random() * 20 + (dS.defense || 0)) {
      const dmg = Math.max(1, Math.round((aS.strength * (0.5 + Math.random())) - (dS.defense || 0) * 0.35));
      dHp -= dmg; log.push('Round ' + round + ': ' + attacker.name + ' hits for ' + dmg + '. (' + Math.max(0, dHp) + ' HP left)');
    } else log.push('Round ' + round + ': ' + attacker.name + ' misses.');
    if (dHp <= 0) break;
    // defender strikes
    const dAtk = defender.attack;
    const dStr = defender.strength;
    if (Math.random() * 20 + dAtk > Math.random() * 20 + aS.defense) {
      const dmg = Math.max(1, Math.round((dStr * (0.5 + Math.random())) - aS.defense * 0.35));
      aHp -= dmg; log.push('Round ' + round + ': ' + defender.name + ' hits for ' + dmg + '. (' + Math.max(0, aHp) + ' HP left)');
    } else log.push('Round ' + round + ': ' + defender.name + ' misses.');
  }
  const won = dHp <= 0 && aHp > 0;
  return { won, attackerHpLeft: Math.max(0, aHp), defenderHpLeft: Math.max(0, dHp), rounds: round, log };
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
  const inSlot = SRV_SHOP.filter(i => i.slot === slot);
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
  const equipped = {}, enchants = {}, inventory = [];
  const maxEnch = level < 8 ? 0 : Math.min(5, Math.floor((level - 6) / 3));
  ['weapon', 'armor', 'amulet', 'boots'].forEach(slot => {
    const item = srvRollBotItem(slot, level);
    equipped[slot] = item.id; inventory.push(item.id);
    if (maxEnch > 0 && Math.random() < 0.4) enchants[item.id] = srvRandInt(1, maxEnch);
  });
  return {
    id: 'bot', name: '🤖 ' + srvPick(SRV_BOT_NAMES) + ' (Bot)',
    charClass: cls.id, faction: srvPick(SRV_FACTIONS), description: '',
    level, xp: 0, gold: 0, fame: 0,
    rating: Math.max(100, (challenger.rating | 0) + srvRandInt(-120, 120)),
    hp: maxHp, maxHp, attack, strength, defense,
    turns: 0, lastTurnAt: 0, inventory, equipped,
    clanName: null, clanTag: null, atInn: false,
    wins: 0, losses: 0, pvpWins: 0, pvpLosses: 0,
    turnCapBonus: 0, enchants, potions: { draught: 0, tonic: 0, charm: 0 },
    buffs: { xpFights: 0, goldDoubleNext: false, suiteFights: 0 },
    prestige: 0, gildedUntil: 0, fatigue: {}, owner: null
  };
}
// Public view of a bot for the client's recap card: identity, effective
// (gear-included) stats, and gear names.
function srvBotView(bot) {
  const eff = srvEffectiveStats(bot);
  return {
    name: bot.name, charClass: bot.charClass, faction: bot.faction,
    level: bot.level, rating: bot.rating,
    hp: eff.maxHp, attack: eff.attack, strength: eff.strength, defense: eff.defense,
    gear: Object.entries(bot.equipped || {}).map(([slot, itemId]) => {
      const item = SRV_SHOP.find(i => i.id === itemId);
      return item ? { slot, name: item.name } : null;
    }).filter(Boolean)
  };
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
        // bot exists only for this response and is never persisted.
        const bot = srvGenerateBot(fighter);
        const botEff = srvEffectiveStats(bot);
        const defender = { name: bot.name, hp: botEff.maxHp, attack: botEff.attack, strength: botEff.strength, defense: botEff.defense };
        const oldRating = fighter.rating | 0;
        fighter.turns -= 2;
        const r = srvSimulateFight(fighter, defender);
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
