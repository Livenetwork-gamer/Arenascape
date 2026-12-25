'use strict';
/* ============================================================
   ArenaScape — GitHub Pages frontend
   ------------------------------------------------------------
   BACKEND CONFIG: set API_BASE_URL to your deployed backend
   (e.g. "https://arenascape-api.<you>.workers.dev") and the
   game switches ALL saving / leaderboard / PvP to that remote
   API (shared across devices). Leave it "" and the game runs
   fully offline, saving every fighter in browser localStorage.
   No secrets belong here — this file is public on GitHub Pages.
   ============================================================ */
const CONFIG = {
  API_BASE_URL: 'https://arenascape-api.livenetwork-gamer.workers.dev' // Cloudflare Worker backend (deployed Dec 14, 2026)
};

/* ---------------- Static game data ---------------- */
const GAME_VERSION = '2.5.1a';
const CLASSES = [
  { id: 'knight', name: 'Knight', flavor: 'Sworn shields of the arena — first in, last out.', blurb: 'Balanced and tough. +2 Defense, +1 Attack.', bonus: { defense: 2, attack: 1 } },
  { id: 'duelist', name: 'Duelist', flavor: 'All flourish and first blood; defence is a rumour they have heard of.', blurb: 'A pure Attack specialist — lands hits more often than anyone. +3 Attack.', bonus: { attack: 3 } },
  { id: 'ranger', name: 'Ranger', flavor: 'Trackers and skirmishers who fight best at the edge of the wilds.', blurb: 'Hardy skirmisher. +2 Attack, +1 Defense, +5 max HP.', bonus: { attack: 2, defense: 1, hp: 5 } },
  { id: 'battlemage', name: 'Battle Mage', flavor: 'Half scholar, half storm — the sword is just the delivery system.', blurb: 'Magic woven into melee. +2 Strength, +1 Attack — hits unusually hard.', bonus: { strength: 2, attack: 1 } }
];
const FACTIONS = [
  { id: 'ember', name: 'Ember Court', flavor: 'Heirs of the first arena flame — all pomp, pageantry and burning ambition.' },
  { id: 'azure', name: 'Azure Covenant', flavor: 'Sworn duelists of the northern isles who treat every bout as a contract.' },
  { id: 'verdant', name: 'Verdant Pact', flavor: 'Wildwood fighters who believe the arena belongs to the patient and the rooted.' },
  { id: 'obsidian', name: 'Obsidian Order', flavor: 'Silent collectors of defeats — theirs and yours. Every loss is studied; none is forgiven.' }
];
const OPPONENTS = [
  { name: 'Pit-Rat Pell', level: 1, hp: 12, attack: 3, strength: 3, defense: 1, gold: 25, xp: 30, fame: 5 },
  { name: 'Brawlin’ Bram', level: 2, hp: 18, attack: 4, strength: 4, defense: 2, gold: 35, xp: 45, fame: 8 },
  { name: 'Sister Needle', level: 3, hp: 24, attack: 6, strength: 5, defense: 3, gold: 50, xp: 65, fame: 12 },
  { name: 'Captain Rook', level: 4, hp: 32, attack: 7, strength: 7, defense: 4, gold: 70, xp: 90, fame: 18 },
  { name: 'The Pale Duelist', level: 5, hp: 40, attack: 9, strength: 8, defense: 5, gold: 95, xp: 120, fame: 25 },
  { name: 'Og the Mountain', level: 6, hp: 55, attack: 10, strength: 11, defense: 6, gold: 130, xp: 160, fame: 35 },
  { name: 'Lady Vex', level: 8, hp: 68, attack: 13, strength: 12, defense: 8, gold: 180, xp: 220, fame: 50 },
  { name: 'The Arena Champion', level: 10, hp: 90, attack: 16, strength: 15, defense: 10, gold: 300, xp: 350, fame: 90 },
  // Multi-turn tiers (added Dec 14, 2026; cranked to FULL compounding the
  // same day at Michael's direction — "mean as fuck"): every stat and
  // reward multiplies 2.5x per turn-cost step up the ladder (2-turn ->
  // 3-turn is x2.5; 3-turn -> 5-turn is x6.25). The raid bosses one-shot
  // current builds by design; they are long-term walls.
  { name: 'Ironjaw Ogre', level: 6, hp: 110, attack: 14, strength: 13, defense: 7, gold: 150, xp: 190, fame: 40, turns: 2 },
  { name: 'Thornback Mauler', level: 9, hp: 160, attack: 18, strength: 17, defense: 10, gold: 240, xp: 300, fame: 65, turns: 2 },
  { name: 'Storm Herald Kael', level: 13, hp: 275, attack: 35, strength: 33, defense: 18, gold: 375, xp: 475, fame: 100, turns: 3 },
  { name: 'Dread Knight Morvain', level: 16, hp: 400, attack: 45, strength: 43, defense: 25, gold: 600, xp: 750, fame: 163, turns: 3 },
  { name: 'Ancient Wyrm Ssyth', level: 22, hp: 1719, attack: 219, strength: 206, defense: 113, gold: 2344, xp: 2969, fame: 625, turns: 5 },
  { name: 'Ragnok, the Pit God', level: 28, hp: 2500, attack: 281, strength: 269, defense: 156, gold: 3750, xp: 4688, fame: 1019, turns: 5 },
  // EVENT (v2.5.1): Father Time, a timed holiday boss. The Arena list
  // pins him to the TOP while his window is upcoming or live and drops
  // him entirely once it ends (see renderOpponents + eventState). The
  // window is enforced by the server in remote mode; the client clock
  // only gates local play. Unlike the raid bosses above he is BEATABLE
  // by design — a real fight with real rewards. Stats sim-tuned
  // Dec 24, 2026 (see the v2.5.1 tuning notes in the test suite).
  { name: 'Father Time', level: 18, hp: 520, attack: 46, strength: 45, defense: 24, gold: 800, xp: 1000, fame: 200, turns: 5, event: { start: '2026-12-25T13:00:00Z', end: '2027-01-03T05:00:00Z' } }
];
const SHOP = [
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
  // Legendary tier (added Dec 14, 2026) — endgame gear priced for boss
  // hunters; far beyond the normal shop's stats.
  { id: 'heralds-striders', name: 'Herald’s Striders', slot: 'boots', price: 1600, bonus: { attack: 9, defense: 7 }, legendary: true },
  { id: 'stormherald-plate', name: 'Stormherald Plate', slot: 'armor', price: 2400, bonus: { defense: 15, hp: 30 }, legendary: true },
  { id: 'wyrmfang-blade', name: 'Wyrmfang Blade', slot: 'weapon', price: 2500, bonus: { attack: 18, strength: 8 }, legendary: true },
  { id: 'heart-of-the-wyrm', name: 'Heart of the Wyrm', slot: 'amulet', price: 3000, bonus: { strength: 16, hp: 50 }, legendary: true },
  { id: 'aegis-of-the-pit-god', name: 'Aegis of the Pit God', slot: 'armor', price: 4800, bonus: { defense: 24, hp: 70 }, legendary: true },
  { id: 'godslayer', name: 'Godslayer', slot: 'weapon', price: 5000, bonus: { attack: 28, strength: 16 }, legendary: true },
  // Event-exclusive (v2.5.1): the New Year's Stash is NOT sold, forged
  // or dropped anywhere else — its only source is Father Time's 10%
  // event drop. The eventOnly flag keeps it out of the shop listing,
  // the Forge craft pool, the generic arena drop pools and bot gear
  // rolls; it lives in this table so instance stats, sell value and
  // enchants resolve exactly like any other item. Each dropped instance
  // also carries a `regen` roll (10-30): while it is the equipped
  // amulet, turns regenerate that percent faster (see regenTurns).
  { id: 'new-year-stash', name: 'New Year’s Stash', slot: 'amulet', price: 3000, bonus: { strength: 15, hp: 45 }, legendary: true, eventOnly: true }
];
/* ---------------- Skills & tactics (v2.5.0) ----------------
   A fighter equips up to 3 skills and orders them as a tactics list.
   Each round of the auto-resolve sim, the fighter fires the FIRST skill
   in tactics order that is off cooldown, unlocked at its current level,
   and whose trigger condition holds — otherwise it makes a normal
   attack. The Worker runs an identical copy (SRV_SKILLS + the mirrored
   sim), so odds previews and server results agree. */
const SKILLS = [
  { id: 'power-strike', name: 'Power Strike', flavor: 'A full-commit swing — your whole body behind the blade.', effect: 'Attack for 2× damage.', unlock: { level: 2 }, cooldown: 3 },
  { id: 'poison-blade', name: 'Poison Blade', flavor: 'A wicked little nick — the venom does the rest.', effect: 'Attack normally. On a hit, the target takes poison damage (20% of your Strength, min 2) at the start of its next 3 turns.', unlock: { level: 3 }, cooldown: 4 },
  { id: 'shield-wall', name: 'Shield Wall', flavor: 'Become the wall the other fighter has to climb.', effect: 'No attack this turn. +8 Defense for 2 rounds.', unlock: { level: 3, classId: 'knight', classLevel: 2 }, cooldown: 5 },
  { id: 'second-wind', name: 'Second Wind', flavor: 'Grit, spite, and one deep breath.', effect: 'No attack this turn. Heal 25% of your max HP. Only triggers while you are below 50% HP.', unlock: { level: 4 }, cooldown: 6 },
  { id: 'arcane-surge', name: 'Arcane Surge', flavor: 'Raw mana, channelled through a sword arm.', effect: 'Attack treating the target’s Defense as half — for both the hit roll and the damage.', unlock: { level: 4, classId: 'battlemage', classLevel: 3 }, cooldown: 4 },
  { id: 'execute', name: 'Execute', flavor: 'Finish it.', effect: 'Attack for +75% damage. Only triggers when the target is below 30% HP.', unlock: { level: 5 }, cooldown: 3 },
  { id: 'bloodlust', name: 'Bloodlust', flavor: 'The crowd’s roar becomes a drumbeat in your ears.', effect: 'No attack this turn. +6 Attack and +6 Strength for 3 rounds.', unlock: { level: 5, classId: 'duelist', classLevel: 4 }, cooldown: 6 },
  { id: 'sunder', name: 'Sunder', flavor: 'Find the strap, the buckle, the weak rivet — and break it.', effect: 'Attack normally. On a hit, the target loses 4 Defense for 3 rounds.', unlock: { level: 5 }, cooldown: 5 },
  { id: 'flurry', name: 'Flurry', flavor: 'Two strikes, one heartbeat.', effect: 'Strike twice this turn, each hit at 60% damage.', unlock: { level: 6, classId: 'ranger', classLevel: 5 }, cooldown: 5 },
  { id: 'pommel-strike', name: 'Pommel Strike', flavor: 'The flat of the blade, right between the eyes.', effect: 'Attack at half damage. On a hit, the target is stunned and skips its next attack.', unlock: { level: 6 }, cooldown: 6 },
  { id: 'leeching-blow', name: 'Leeching Blow', flavor: 'What you take from them, you keep.', effect: 'Attack normally. On a hit, heal for half the damage dealt.', unlock: { level: 8 }, cooldown: 5 },
  { id: 'last-stand', name: 'Last Stand', flavor: 'Cornered fighters are the dangerous ones.', effect: 'Attack for 2.5× damage. Only triggers while you are below 25% HP.', unlock: { level: 9 }, cooldown: 6 }
];
function skillById(id) { return SKILLS.find(s => s.id === id) || null; }
function skillUnlockLevel(f, sk) { return (sk.unlock.classId && f.charClass === sk.unlock.classId) ? sk.unlock.classLevel : sk.unlock.level; }
function skillUnlocked(f, sk) { return (f.level || 1) >= skillUnlockLevel(f, sk); }
function skillUnlockText(sk) {
  return sk.unlock.classId
    ? classById(sk.unlock.classId).name + 's unlock at level ' + sk.unlock.classLevel + ' · everyone else at level ' + sk.unlock.level
    : 'Unlocks at level ' + sk.unlock.level;
}
/* ---------------- Loot, rarity & the Forge (v2.5.0) ----------------
   Gear is held as item INSTANCES: { id, baseId, rarity, bonus, enchant }
   where bonus uses short keys { atk, str, def, hp } rolled on top of the
   base shop item's stats. fighter.inventory holds the instances;
   fighter.equipped maps slot -> instance id. */
const RARITIES = {
  common: { name: 'Common', mult: 1, cls: 'rarity-common' },
  rare: { name: 'Rare', mult: 1.5, cls: 'rarity-rare' },
  epic: { name: 'Epic', mult: 2.5, cls: 'rarity-epic' },
  legendary: { name: 'Legendary', mult: 4, cls: 'rarity-legendary' }
};
const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];
const FORGE_COSTS = {
  rare: { materials: { scrap: 5 }, gold: 150 },
  epic: { materials: { essence: 8 }, gold: 400 },
  legendary: { materials: { scale: 3, essence: 8 }, gold: 1200 }
};
const MATERIAL_NAMES = { scrap: '⚙️ Scrap', essence: '🔮 Essence', scale: '🐉 Wyrm Scale' };
/* ---------------- Clan raids (v2.5.0) ----------------
   Shared-HP clan bosses. Remote mode is server-authoritative (the
   Worker rolls every hit); local mode keeps one device-local raid with
   identical numbers. Boss DEF/ATK/STR mirror the arena raid bosses. */
const RAID_BOSSES = {
  ssyth: { id: 'ssyth', name: 'Ssyth, the World-Wyrm', maxHp: 60000, attack: 219, strength: 206, defense: 113 },
  ragnok: { id: 'ragnok', name: 'Ragnok, Herald of the Pit', maxHp: 90000, attack: 281, strength: 269, defense: 156 }
};
const RAID_FEE = 500;
const RAID_DURATION_MS = 72 * 60 * 60 * 1000;
const RAID_REWARDS = { gold: 5000, fame: 300, scale: 6 };
/* ---------------- Timed event: Father Time (v2.5.1) ----------------
   Pure time logic shared by the Arena list rendering, the local fight
   gate, the drop branch and the New Year theme toggle, so tests can
   pass explicit timestamps instead of mocking the clock. The Worker
   mirrors eventState (srvEventState) with identical window constants
   and is the real gate in remote mode. States: 'upcoming' (card shown
   with a countdown, fight locked), 'live' (fightable, countdown to the
   end), 'ended' (card gone, theme off). */
function eventState(opp, nowMs) {
  if (!opp || !opp.event) return 'live';
  const start = Date.parse(opp.event.start), end = Date.parse(opp.event.end);
  return nowMs < start ? 'upcoming' : nowMs < end ? 'live' : 'ended';
}
function formatDuration(ms) {
  let s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); const sec = s - m * 60;
  return d + 'd ' + h + 'h ' + m + 'm ' + sec + 's';
}
function eventCountdownText(opp, nowMs) {
  const st = eventState(opp, nowMs);
  if (st === 'upcoming') return 'Starts in ' + formatDuration(Date.parse(opp.event.start) - nowMs);
  if (st === 'live') return 'Leaves in ' + formatDuration(Date.parse(opp.event.end) - nowMs);
  return '';
}
function eventOpponent() { return OPPONENTS.find(o => o.event) || null; }
const LEGENDS = [
  { name: 'Silverion the Founder', level: 20, fame: 5000, rating: 2100 },
  { name: 'Queen of the Pit', level: 16, fame: 2900, rating: 1880 },
  { name: 'Old Man Randox', level: 14, fame: 2100, rating: 1760 }
];
const MAX_TURNS = 12;
const TURN_REGEN_MS = 5 * 60 * 1000; // 1 turn every 5 minutes
const STORAGE_KEY = 'arenascape_save_v1';

/* ---------------- State ---------------- */
let state = loadLocal();
let remoteMode = Boolean(CONFIG.API_BASE_URL);
let remoteFightersCache = [];

function blankState() { return { fighters: [], activeId: null, history: [] }; }
function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (p && Array.isArray(p.fighters)) return p; }
  } catch (e) { /* corrupted save -> start fresh */ }
  return blankState();
}
function saveLocal() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

function uid() { return 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function classById(id) { return CLASSES.find(c => c.id === id) || CLASSES[0]; }
function factionById(id) { return FACTIONS.find(f => f.id === id) || FACTIONS[0]; }

function fnvHash(value) {
  // FNV-1a hash — fallback for account password hashing when Web Crypto
  // (SHA-256) is unavailable. A casual deterrent, not bank security.
  let h = 0x811c9dc5;
  const s = 'arenascape:' + String(value);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'h' + h.toString(36);
}
function makeFighter(name, charClass, faction, description) {
  const cls = classById(charClass);
  const b = cls.bonus || {};
  return {
    id: uid(), name: String(name).slice(0, 24), charClass, faction,
    description: String(description || '').slice(0, 120),
    level: 1, xp: 0, gold: 50, fame: 0, rating: 1000,
    hp: 20 + (b.hp || 0), maxHp: 20 + (b.hp || 0),
    attack: 5 + (b.attack || 0), strength: 5 + (b.strength || 0), defense: 5 + (b.defense || 0),
    turns: MAX_TURNS, lastTurnAt: Date.now(),
    inventory: [], equipped: {},
    clanName: null, clanTag: null, atInn: true, fatigue: {}, owner: null,
    skills: [], tactics: [], materials: { scrap: 0, essence: 0, scale: 0 },
    turnCapBonus: 0, enchants: {}, potions: { draught: 0, tonic: 0, charm: 0 },
    buffs: { xpFights: 0, goldDoubleNext: false, suiteFights: 0 }, prestige: 0, gildedUntil: 0,
    wins: 0, losses: 0, pvpWins: 0, pvpLosses: 0,
    createdAt: new Date().toISOString()
  };
}
function active() { return allFighters().find(f => f.id === state.activeId) || null; }
function allFighters() { return remoteMode ? remoteFightersCache : state.fighters; }
function localFighter(id) { return state.fighters.find(f => f.id === id); }

/* ---------------- Gold sinks: shared helpers ---------------- */
function normalizeFighter(f) {
  if (!f) return f;
  if (f.turnCapBonus == null) f.turnCapBonus = 0;
  if (!f.enchants) f.enchants = {};
  if (!f.potions) f.potions = { draught: 0, tonic: 0, charm: 0 };
  if (!f.buffs) f.buffs = { xpFights: 0, goldDoubleNext: false, suiteFights: 0 };
  if (f.prestige == null) f.prestige = 0;
  if (f.gildedUntil == null) f.gildedUntil = 0;
  if ('pinHash' in f) delete f.pinHash; // v2.0.2: the legacy per-fighter lock field is gone — records shed it on save
  if (!f.fatigue) f.fatigue = {};
  if (f.owner === undefined) f.owner = null;
  // v2.5.0: skills/tactics/materials defaults. Tactics always mirrors the
  // equipped skill set (player order preserved, new equips appended).
  if (!Array.isArray(f.skills)) f.skills = [];
  f.skills = f.skills.filter(id => skillById(id));
  if (!Array.isArray(f.tactics)) f.tactics = [];
  f.tactics = f.tactics.filter(id => f.skills.includes(id));
  f.skills.forEach(id => { if (!f.tactics.includes(id)) f.tactics.push(id); });
  if (!f.materials || typeof f.materials !== 'object') f.materials = { scrap: 0, essence: 0, scale: 0 };
  ['scrap', 'essence', 'scale'].forEach(k => { if (typeof f.materials[k] !== 'number') f.materials[k] = 0; });
  migrateGear(f);
  return f;
}
/* ---------------- Item instances (v2.5.0) ---------------- */
function itemUid() { return 'i_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9); }
function shopItem(baseId) { return SHOP.find(i => i.id === baseId) || null; }
function blankBonus() { return { atk: 0, str: 0, def: 0, hp: 0 }; }
function rollRarityBonus(base, rarity) {
  // Bonus points by tier (rare 1-2, epic 3-5, legendary 6-9), scattered
  // over the stats the base item already grants; HP is always eligible
  // and each HP point is worth +5 (HP is a bigger-number stat here).
  const bonus = blankBonus();
  if (!base || !rarity || rarity === 'common') return bonus;
  const total = rarity === 'rare' ? randInt(1, 2) : rarity === 'epic' ? randInt(3, 5) : randInt(6, 9);
  const keys = [];
  if (base.bonus.attack) keys.push('atk');
  if (base.bonus.strength) keys.push('str');
  if (base.bonus.defense) keys.push('def');
  keys.push('hp');
  for (let i = 0; i < total; i++) { const k = pickRand(keys); if (k === 'hp') bonus.hp += 5; else bonus[k] += 1; }
  return bonus;
}
function makeInstance(baseId, rarity) {
  const base = shopItem(baseId);
  const r = rarity && RARITIES[rarity] ? rarity : 'common';
  return { id: itemUid(), baseId, rarity: r, bonus: rollRarityBonus(base, r), enchant: 0 };
}
/* Total stats one instance grants: base shop stats + rolled bonus +
   enchant (+1 to the base item's primary stat per enchant level). */
function instanceStats(inst) {
  const base = inst && shopItem(inst.baseId);
  if (!base) return null;
  const st = { attack: base.bonus.attack || 0, strength: base.bonus.strength || 0, defense: base.bonus.defense || 0, hp: base.bonus.hp || 0 };
  const b = inst.bonus || {};
  st.attack += b.atk || 0; st.strength += b.str || 0; st.defense += b.def || 0; st.hp += b.hp || 0;
  const ench = inst.enchant || 0;
  if (ench > 0) { const pk = primaryBonusKey(base); if (pk) st[pk] += ench; }
  return st;
}
function instanceSellValue(inst) {
  const base = inst && shopItem(inst.baseId);
  if (!base) return 0;
  const mult = (RARITIES[inst.rarity] || RARITIES.common).mult;
  return Math.floor(base.price * mult / 2);
}
function bonusText(bonus) {
  const b = bonus || {};
  const parts = [];
  if (b.atk) parts.push('+' + b.atk + ' ATK');
  if (b.str) parts.push('+' + b.str + ' STR');
  if (b.def) parts.push('+' + b.def + ' DEF');
  if (b.hp) parts.push('+' + b.hp + ' HP');
  return parts.join(', ');
}
function instanceLabel(inst) {
  const base = inst && shopItem(inst.baseId);
  if (!base) return 'Unknown item';
  const r = RARITIES[inst.rarity] || RARITIES.common;
  return (base.legendary ? '🌟 ' : '') + (inst.rarity && inst.rarity !== 'common' ? r.name + ' ' : '') + base.name + (inst.enchant ? ' +' + inst.enchant : '');
}
function instanceNameHtml(inst) {
  const base = inst && shopItem(inst.baseId);
  if (!base) return 'Unknown item';
  const r = RARITIES[inst.rarity] || RARITIES.common;
  const label = (inst.rarity && inst.rarity !== 'common' ? r.name + ' ' : '') + base.name + (inst.enchant ? ' +' + inst.enchant : '');
  return (base.legendary ? '🌟 ' : '') + '<span class="' + r.cls + '">' + esc(label) + '</span>';
}
function findInstance(f, instanceId) { return (f.inventory || []).find(i => i && i.id === instanceId) || null; }
function equippedInstance(f, slot) { const id = f.equipped && f.equipped[slot]; return id ? findInstance(f, id) : null; }
/* Convert pre-v2.5.0 gear (inventory = shop id strings, equipped =
   slot -> shop id, enchants = shop id -> level) to item instances, 1:1,
   preserving every item and its enchant level. Idempotent: a record
   already holding instances passes through unchanged. The legacy
   per-item enchant (which applied to the item type) lands on the first
   instance of that base item. */
function migrateGear(f) {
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
      const inst = { id: itemUid(), baseId: entry, rarity: 'common', bonus: blankBonus(), enchant: ench };
      newInv.push(inst); (byBase[entry] = byBase[entry] || []).push(inst);
    } else if (entry && typeof entry === 'object' && entry.baseId) {
      if (!entry.id) entry.id = itemUid();
      if (!entry.rarity || !RARITIES[entry.rarity]) entry.rarity = 'common';
      if (!entry.bonus || typeof entry.bonus !== 'object') entry.bonus = blankBonus();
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
    // Legacy shop id: point the slot at the first unused instance of it,
    // or mint one if the equipped item was never in the inventory list.
    const cand = (byBase[v] || []).find(i => !used.has(i.id));
    if (cand) { f.equipped[slot] = cand.id; used.add(cand.id); return; }
    const ench = enchantUsed.has(v) ? 0 : (oldEnchants[v] || 0);
    enchantUsed.add(v);
    const inst = { id: itemUid(), baseId: v, rarity: 'common', bonus: blankBonus(), enchant: ench };
    f.inventory.push(inst); used.add(inst.id); f.equipped[slot] = inst.id;
  });
  // v2.5.1: a New Year's Stash instance saved without its regen roll
  // gets the deterministic default of 10 (the Worker agrees).
  f.inventory.forEach(inst => {
    if (inst && inst.baseId === 'new-year-stash' && !(typeof inst.regen === 'number' && isFinite(inst.regen))) inst.regen = 10;
  });
  f.enchants = {}; // enchant levels now live on the instances themselves
  return f;
}
const FATIGUE_RESET_MS = 4 * 60 * 60 * 1000; // 4 hours
function fatigueMult(count) { return count >= 10 ? 0.25 : count >= 6 ? 0.5 : count >= 3 ? 0.75 : 1; }
function fatigueInfo(f, opp) {
  if (!f || !f.fatigue) return { mult: 1, count: 0 };
  const fe = f.fatigue[opp.name];
  if (!fe || (Date.now() - (fe.last || 0)) > FATIGUE_RESET_MS) return { mult: 1, count: 0 };
  return { mult: fatigueMult(fe.count), count: fe.count };
}
function maxTurnsFor(f) { return MAX_TURNS + (f.turnCapBonus || 0); }
function prestigeMult(f) { return 1 + 0.1 * (f.prestige || 0); }
function turnCapCost(f) { return 500 * Math.pow(3, f.turnCapBonus || 0); }
function primaryBonusKey(item) {
  let best = null, bestVal = -1;
  Object.entries(item.bonus || {}).forEach(([k, v]) => { if (v > bestVal) { bestVal = v; best = k; } });
  return best;
}
function isGilded(f) { return (f.gildedUntil || 0) > Date.now(); }
function gildedName(f) { return isGilded(f) ? '<span class="gilded">' + esc(f.name) + ' ✨</span>' : esc(f.name); }

const WYRM_SET = ['wyrmfang-blade', 'heart-of-the-wyrm', 'stormherald-plate'];
function wyrmSetEquipped(f) {
  const bases = Object.values(f.equipped || {}).map(iid => { const inst = findInstance(f, iid); return inst ? inst.baseId : null; });
  return WYRM_SET.every(id => bases.includes(id));
}
function effectiveStats(f) {
  const s = { attack: f.attack, strength: f.strength, defense: f.defense, maxHp: f.maxHp };
  const equippedBases = [];
  Object.values(f.equipped || {}).forEach(instanceId => {
    const inst = findInstance(f, instanceId);
    if (!inst) return;
    const st = instanceStats(inst);
    if (!st) return;
    s.attack += st.attack; s.strength += st.strength; s.defense += st.defense; s.maxHp += st.hp;
    equippedBases.push(inst.baseId);
  });
  // Wyrm set bonus (v2.5.0): all three pieces equipped at once.
  if (WYRM_SET.every(id => equippedBases.includes(id))) { s.attack += 8; s.strength += 8; s.maxHp += 25; }
  return s;
}
/* The New Year's Stash turn-regen roll (v2.5.1): honored ONLY while
   that instance is the fighter's equipped amulet. A missing/invalid
   roll reads as the deterministic default 10, and the honored value is
   clamped to the 10-30 roll range, so a tampered save claiming more
   gets read as 30 at most. The Worker mirrors this exactly
   (srvInstanceRegenPct / srvTurnRegenIntervalMs). */
function instanceRegenPct(inst) {
  if (!inst || inst.baseId !== 'new-year-stash') return 0;
  const v = typeof inst.regen === 'number' && isFinite(inst.regen) ? Math.round(inst.regen) : 10;
  return Math.min(30, Math.max(10, v));
}
function equippedStashRegenPct(f) {
  const inst = f && f.equipped ? findInstance(f, f.equipped.amulet) : null;
  return inst ? instanceRegenPct(inst) : 0;
}
function turnRegenIntervalMs(f) {
  const pct = equippedStashRegenPct(f);
  return pct > 0 ? TURN_REGEN_MS / (1 + pct / 100) : TURN_REGEN_MS;
}
function stashRegenLineHtml(inst) {
  const pct = instanceRegenPct(inst);
  return pct > 0 ? '<br><span class="muted small">⏱ Turns regenerate ' + pct + '% faster while equipped</span>' : '';
}
function regenTurns(f) {
  if (!f) return;
  const cap = maxTurnsFor(f);
  if (f.turns >= cap) { f.lastTurnAt = Date.now(); return; }
  const interval = turnRegenIntervalMs(f);
  const elapsed = Date.now() - (f.lastTurnAt || Date.now());
  const gained = Math.floor(elapsed / interval);
  if (gained > 0) { f.turns = Math.min(cap, f.turns + gained); f.lastTurnAt = (f.lastTurnAt || Date.now()) + gained * interval; }
}
function spendTurns(f, n) {
  regenTurns(f);
  if (f.turns < n) { toast('Not enough turns (' + f.turns + '/' + n + '). Turns regenerate 1 every 5 minutes, or rest at the Inn.'); return false; }
  f.turns -= n; return true;
}
function gainXp(f, amount, log) {
  f.xp += amount;
  let need = f.level * 100;
  while (f.xp >= need) {
    f.xp -= need; f.level += 1; f.maxHp += 4; f.hp = effectiveStats(f).maxHp; need = f.level * 100;
    if (log) log.push('⭐ LEVEL UP! ' + f.name + ' is now level ' + f.level + '. Max HP increased, fully healed.');
  }
}
function elo(a, b, aWon) {
  const expected = 1 / (1 + Math.pow(10, (b - a) / 400));
  return Math.round(a + 32 * ((aWon ? 1 : 0) - expected));
}

/* ---------------- Combat engine ----------------
   v2.5.0: the sim carries per-combatant skill state (cooldowns, poison,
   buffs, defense debuffs, stun). A combatant with no skills fights
   EXACTLY as before — same rolls, same log lines — so unskilled bouts
   are unchanged. The Worker mirrors this code line for line. */
function makeCombatant(name, stats, hp, maxHp, fighter) {
  return {
    name, stats, hp, maxHp,
    tactics: fighter && Array.isArray(fighter.tactics) ? fighter.tactics.slice() : [],
    skills: fighter && Array.isArray(fighter.skills) ? fighter.skills : [],
    level: fighter ? (fighter.level || 1) : 1, charClass: fighter ? fighter.charClass : null,
    cds: {}, poisonDmg: 0, poisonRounds: 0, defBuff: 0, defBuffRounds: 0,
    atkBuff: 0, strBuff: 0, buffRounds: 0, defDown: 0, defDownRounds: 0, stunned: false
  };
}
function cAtk(c) { return c.stats.attack + (c.buffRounds > 0 ? c.atkBuff : 0); }
function cStr(c) { return c.stats.strength + (c.buffRounds > 0 ? c.strBuff : 0); }
function cDef(c) { return Math.max(0, (c.stats.defense || 0) + (c.defBuffRounds > 0 ? c.defBuff : 0) - (c.defDownRounds > 0 ? c.defDown : 0)); }
function pickSkill(c, foe) {
  for (const id of c.tactics) {
    if (!c.skills.includes(id)) continue;
    const sk = skillById(id); if (!sk) continue;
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
function strike(att, def, log, round, opts) {
  const mult = (opts && opts.mult) || 1;
  const dDef = cDef(def) * ((opts && opts.defScale) || 1);
  if (Math.random() * 20 + cAtk(att) > Math.random() * 20 + dDef) {
    const base = Math.max(1, Math.round(cStr(att) * (0.5 + Math.random()) - dDef * 0.35));
    const dmg = Math.max(1, Math.round(base * mult));
    def.hp -= dmg;
    log.push('Round ' + round + ': ' + att.name + ' hits for ' + dmg + '. (' + Math.max(0, def.hp) + ' HP left)');
    return { hit: true, dmg };
  }
  log.push('Round ' + round + ': ' + att.name + ' misses.');
  return { hit: false, dmg: 0 };
}
function takeTurn(att, def, log, round) {
  if (att.poisonRounds > 0) {
    att.hp -= att.poisonDmg;
    att.poisonRounds--;
    log.push('☠️ ' + att.name + ' takes ' + att.poisonDmg + ' poison damage. (' + Math.max(0, att.hp) + ' HP left)');
    if (att.hp <= 0) return;
  }
  if (att.stunned) { att.stunned = false; log.push('💫 ' + att.name + ' is stunned and cannot attack!'); return; }
  const sk = pickSkill(att, def);
  if (!sk) { strike(att, def, log, round, null); return; }
  att.cds[sk.id] = sk.cooldown;
  log.push('Round ' + round + ': ⚡ ' + att.name + ' uses ' + sk.name + '!');
  switch (sk.id) {
    case 'power-strike': strike(att, def, log, round, { mult: 2 }); break;
    case 'execute': strike(att, def, log, round, { mult: 1.75 }); break;
    case 'last-stand': strike(att, def, log, round, { mult: 2.5 }); break;
    case 'arcane-surge': strike(att, def, log, round, { defScale: 0.5 }); break;
    case 'flurry':
      strike(att, def, log, round, { mult: 0.6 });
      if (def.hp > 0) strike(att, def, log, round, { mult: 0.6 });
      break;
    case 'poison-blade': {
      const r = strike(att, def, log, round, null);
      if (r.hit && def.hp > 0) { def.poisonDmg = Math.max(2, Math.round(cStr(att) * 0.2)); def.poisonRounds = 3; log.push('☠️ ' + def.name + ' is poisoned (' + def.poisonDmg + ' damage/round for 3 rounds)!'); }
      break;
    }
    case 'sunder': {
      const r = strike(att, def, log, round, null);
      if (r.hit && def.hp > 0) { def.defDown = 4; def.defDownRounds = 3; log.push('🔨 ' + def.name + '’s armor is sundered (-4 DEF for 3 rounds)!'); }
      break;
    }
    case 'leeching-blow': {
      const r = strike(att, def, log, round, null);
      if (r.hit && r.dmg > 0) { const heal = Math.min(Math.floor(r.dmg / 2), att.maxHp - att.hp); if (heal > 0) { att.hp += heal; log.push('🩸 ' + att.name + ' leeches ' + heal + ' HP. (' + att.hp + ' HP left)'); } }
      break;
    }
    case 'pommel-strike': {
      const r = strike(att, def, log, round, { mult: 0.5 });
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
    default: strike(att, def, log, round, null);
  }
}
function endRound(c) {
  Object.keys(c.cds).forEach(k => { if (c.cds[k] > 0) c.cds[k]--; });
  if (c.defBuffRounds > 0) c.defBuffRounds--;
  if (c.buffRounds > 0) c.buffRounds--;
  if (c.defDownRounds > 0) c.defDownRounds--;
}
function simulateFight(attacker, defender, defenderIsPlayer) {
  const aS = effectiveStats(attacker);
  const dS = defenderIsPlayer ? effectiveStats(defender) : defender;
  const A = makeCombatant(attacker.name, aS, attacker.hp, aS.maxHp, attacker);
  const D = makeCombatant(defender.name, dS, defender.hp, defenderIsPlayer ? dS.maxHp : defender.hp, defenderIsPlayer ? defender : null);
  const log = [];
  log.push('⚔️ ' + attacker.name + ' (HP ' + A.hp + ') vs ' + defender.name + ' (HP ' + D.hp + ')');
  let round = 0;
  while (A.hp > 0 && D.hp > 0 && round < 200) {
    round++;
    takeTurn(A, D, log, round);
    if (D.hp > 0 && A.hp > 0) takeTurn(D, A, log, round);
    endRound(A); endRound(D);
  }
  const won = D.hp <= 0 && A.hp > 0;
  return { won, attackerHpLeft: Math.max(0, A.hp), defenderHpLeft: Math.max(0, D.hp), rounds: round, log };
}

/* ---------------- Persistence: local vs remote ---------------- */
async function api(path, opts) {
  const res = await fetch(CONFIG.API_BASE_URL.replace(/\/$/, '') + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}));
  if (!res.ok) {
    let msg = 'API ' + res.status;
    try { const data = await res.json(); if (data && data.error) msg = data.error; } catch (e) {}
    const err = new Error(msg); err.status = res.status; err.serverError = true;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}
function setConn(mode, text) {
  const el = document.getElementById('connectionStatus');
  el.className = 'conn ' + mode; el.textContent = text;
}
async function initRemote() {
  if (!remoteMode) { setConn('local', '● Local save (this browser)'); return; }
  try {
    remoteFightersCache = await api('/fighters');
    setConn('remote', '● Server save (shared multiplayer)');
    document.getElementById('btnRefreshRemote').classList.remove('hidden');
  } catch (e) {
    remoteMode = false;
    setConn('error', '● Server unreachable — fell back to local save');
    toast('Backend unreachable, using local saves instead. Check CONFIG.API_BASE_URL in js/game.js.');
  }
}
let busy = false;
function setBusy(v) { busy = v; try { document.body.classList.toggle('is-busy', v); } catch (e) {} }
async function persistFighter(f) {
  setBusy(true);
  try {
    if (remoteMode) {
      try { await api('/fighters/' + encodeURIComponent(f.id), { method: 'PUT', body: JSON.stringify(f) }); }
      catch (e) { toast('Could not save to server: ' + e.message); }
      await refreshRemote();
    } else saveLocal();
  } finally { setBusy(false); }
}
async function refreshRemote() {
  if (!remoteMode) return;
  try { remoteFightersCache = await api('/fighters'); } catch (e) {}
  renderAll();
}
/* ---------------- Accounts (lightweight login) ---------------- */
let sessionUser = null;
try { sessionUser = localStorage.getItem('arenascape_session_user') || null; } catch (e) {}
function setSession(u) {
  sessionUser = u;
  try { if (u) localStorage.setItem('arenascape_session_user', u); else localStorage.removeItem('arenascape_session_user'); } catch (e) {}
}
/* Auto-link (v2.0.1): there is no manual claim step anymore. Whenever a
   player is logged in, this device's own fighters whose server record is
   still ownerless are linked to the account automatically and silently,
   via the normal PUT save, before the Lobby renders. A failed link save
   never breaks boot or login: the fighter stays visible in the Lobby
   (see lobbyFighters) and the link is retried on the next login/reload. */
let autoLinkRunning = false;
async function autoLinkFighters() {
  if (!remoteMode || !sessionUser || autoLinkRunning) return;
  autoLinkRunning = true;
  try {
    let linked = 0;
    for (const local of state.fighters) {
      const srv = remoteFightersCache.find(f => f.id === local.id);
      if (!srv || srv.owner) continue;
      srv.owner = sessionUser;
      try {
        await api('/fighters/' + encodeURIComponent(srv.id), { method: 'PUT', body: JSON.stringify(srv) });
        local.owner = sessionUser;
        linked++;
      } catch (e) { srv.owner = null; /* leave unlinked — retried next login/reload */ }
    }
    if (linked) {
      saveLocal();
      toast('🏷 ' + linked + (linked === 1 ? ' fighter' : ' fighters') + ' on this device linked to your account (' + sessionUser + ').');
      await refreshRemote();
    }
  } catch (e) { /* auto-link must never break boot or login */ }
  finally { autoLinkRunning = false; }
}
async function hashPassword(username, password) {
  const s = 'arenascape:' + String(username).toLowerCase() + ':' + String(password);
  try {
    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return 'sha256:' + [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  return fnvHash(s);
}
async function accountCall(path, body) {
  try {
    const res = await fetch(CONFIG.API_BASE_URL.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let data = null; try { data = await res.json(); } catch (e) {}
    return { status: res.status, data };
  } catch (e) { return { status: 0, data: { error: 'Network error — is the backend reachable?' } }; }
}
function renderAccount() {
  const logged = Boolean(sessionUser);
  $('accountStatus').innerHTML = logged
    ? 'Logged in as <strong>' + esc(sessionUser) + '</strong> — your fighters are linked to your account automatically, and only you can press PLAY for them.'
    : (remoteMode ? 'Not logged in. Register or log in and your fighters link to your account automatically: only the owner account can press PLAY for them. Fighter profiles are private — view them from the Hall of Fame, or scout fighters you have dueled in PvP.' : 'Accounts need the server connection — in local mode fighters live in this browser only.');
  $('btnLogout').classList.toggle('hidden', !logged);
  $('btnLogin').classList.toggle('hidden', logged);
  $('btnRegister').classList.toggle('hidden', logged);
  $('loginUser').classList.toggle('hidden', logged);
  $('loginPass').classList.toggle('hidden', logged);
}
async function doAuth(isRegister) {
  if (!remoteMode) { toast('Accounts need the server connection.'); return; }
  const username = String($('loginUser').value || '').trim();
  const password = String($('loginPass').value || '');
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) { toast('Username must be 3–20 characters: letters, numbers, underscore.'); return; }
  if (password.length < 6) { toast('Password must be at least 6 characters.'); return; }
  const passHash = await hashPassword(username, password);
  const res = await accountCall(isRegister ? '/accounts' : '/accounts/login', { username, passHash });
  if (isRegister && res.status === 201) { setSession((res.data && res.data.username) || username); toast('Account created — welcome, ' + sessionUser + '!'); }
  else if (!isRegister && res.status === 200) { setSession((res.data && res.data.username) || username); toast('Logged in as ' + sessionUser + '.'); }
  else toast(((res.data && res.data.error) || 'Account request failed') + ' (' + res.status + ')');
  await autoLinkFighters();
  renderAccount(); renderAll();
}

async function createFighterFlow(name, charClass, faction, description, makeActive) {
  const f = makeFighter(name, charClass, faction, description);
  if (sessionUser) f.owner = sessionUser;
  if (remoteMode) {
    try {
      const created = await api('/fighters', { method: 'POST', body: JSON.stringify(f) });
      if (created && created.id) f.id = created.id;
      await refreshRemote();
    } catch (e) {
      if (e.serverError) { await noticeAsync(e.message); return null; }
      toast('Server create failed (' + e.message + ') — saved locally instead.'); remoteMode = false; setConn('error', '● Server unreachable — fell back to local save');
    }
  }
  if (!remoteMode) { state.fighters.push(f); }
  if (makeActive) state.activeId = f.id;
  if (!remoteMode) saveLocal();
  return f;
}

/* ---------------- Recording results ---------------- */
async function recordPvpResult(winner, loser, logLines) {
  // Local bookkeeping is already applied by the caller; in remote mode
  // the server is authoritative for BOTH fighters, so post the result
  // and re-pull the shared board.
  if (remoteMode) {
    try {
      await api('/pvp/result', { method: 'POST', body: JSON.stringify({ winnerId: winner.id, loserId: loser.id }) });
      await refreshRemote();
      return;
    } catch (e) { toast('PvP result could not be recorded on the server: ' + e.message); }
  }
  saveLocal();
}
async function recordFight(f, entry) {
  state.history.unshift(entry); state.history = state.history.slice(0, 50);
  if (remoteMode) {
    try { await api('/fights', { method: 'POST', body: JSON.stringify(Object.assign({ fighterId: f.id }, entry)) }); } catch (e) {}
    await persistFighter(f);
  } else saveLocal();
}

/* ---------------- Random matchmaking ---------------- */
async function getRandomOpponent(me) {
  if (remoteMode) {
    // Shared-database matchmaking: server excludes the requester and
    // anyone resting at the Inn, and prefers near level/rating.
    const data = await api('/pvp/random-opponent?fighterId=' + encodeURIComponent(me.id));
    if (data && data.fighter) return remoteFightersCache.find(f => f.id === data.fighter.id) || data.fighter;
    return null;
  }
  // Local fallback: random eligible locally-saved profile.
  const pool = state.fighters.filter(f => f.id !== me.id && !f.atInn);
  if (!pool.length) return null;
  pool.sort((a, b) => (Math.abs(a.level - me.level) + Math.abs(a.rating - me.rating) / 100) - (Math.abs(b.level - me.level) + Math.abs(b.rating - me.rating) / 100));
  const near = pool.slice(0, Math.max(1, Math.ceil(pool.length / 2)));
  return near[Math.floor(Math.random() * near.length)];
}

/* ---------------- UI helpers ---------------- */
function $(id) { return document.getElementById(id); }
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add('hidden'), 3600);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function showInlineLog(anchor, text) {
  // Show a fight recap directly under the action that caused it.
  document.querySelectorAll('.inline-recap').forEach(el => el.remove());
  if (!anchor) return;
  const div = document.createElement('div');
  div.className = 'log inline-recap';
  div.textContent = text;
  anchor.after(div);
  setTimeout(() => { try { div.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} }, 60);
}

function renderAll() {
  const me = active();
  // New Year theme (v2.5.1): on from ship until the Father Time event
  // ends (countdown + live phases), off automatically afterwards. Pure
  // CSS overrides under body.ny-theme — see css/styles.css.
  const evOpp = eventOpponent();
  if (evOpp) document.body.classList.toggle('ny-theme', eventState(evOpp, Date.now()) !== 'ended');
  // Visibility first: renderHud measures the HUD for the scroll-linked
  // collapse (v2.0.3b), and a display:none HUD measures 0.
  $('lobby').classList.toggle('hidden', Boolean(me));
  $('game').classList.toggle('hidden', !me);
  $('hud').classList.toggle('hidden', !me);
  renderAccount();
  $('fabNav').classList.toggle('hidden', !me);
  buildFabMenu();
  renderLobby();
  if (me) { allFighters().forEach(normalizeFighter); regenTurns(me); renderHud(me); renderOpponents(); renderSkills(me); renderShop(me); renderInn(me); renderClan(me); renderUpgrades(me); renderPvp(me); renderHall(); renderHistory(); }
}
function renderHud(f) {
  const s = effectiveStats(f);
  $('hudName').textContent = f.name;
  $('hudClassFaction').textContent = '— ' + classById(f.charClass).name + ' · ' + factionById(f.faction).name + (f.description ? ' · “' + f.description + '”' : '');
  $('hudLevel').textContent = f.level; $('hudHp').textContent = f.hp + '/' + s.maxHp;
  $('hudGold').textContent = f.gold; $('hudFame').textContent = f.fame;
  $('hudTurns').textContent = f.turns; $('hudRating').textContent = f.rating; $('hudXp').textContent = f.xp + '/' + (f.level * 100);
  $('hudMini').innerHTML = '<strong>' + esc(f.name) + '</strong><span>⭐ ' + f.level + '</span><span>❤️ ' + f.hp + '/' + s.maxHp + '</span><span>🪙 ' + f.gold + '</span><span>⚡ ' + f.turns + ' turns</span>' + (f.atInn ? '<span>🛡️ Inn</span>' : '');
  $('hudHpBar').style.width = Math.max(0, Math.min(100, s.maxHp ? (f.hp / s.maxHp) * 100 : 0)) + '%';
  $('hudXpBar').style.width = Math.max(0, Math.min(100, (f.xp / (f.level * 100)) * 100)) + '%';
  $('hudClan').classList.toggle('hidden', !f.clanName);
  if (f.clanName) $('hudClan').textContent = '[' + f.clanTag + '] ' + f.clanName;
  $('hudInn').classList.toggle('hidden', !f.atInn);
  normalizeFighter(f);
  $('hudOwner').classList.toggle('hidden', !f.owner);
  if (f.owner) $('hudOwner').textContent = 'by ' + f.owner + (f.owner === sessionUser ? ' (you)' : '');
  $('hudStats').innerHTML = '<div>⚔️ Attack<br><b>' + s.attack + '</b></div><div>💪 Strength<br><b>' + s.strength + '</b></div><div>🛡️ Defense<br><b>' + s.defense + '</b></div><div>Arena<br><b>' + f.wins + 'W / ' + f.losses + 'L</b></div><div>PvP<br><b>' + f.pvpWins + 'W / ' + f.pvpLosses + 'L</b></div>';
  const pills = [];
  if (f.prestige) pills.push('<span class="pill">👑 Prestige ' + f.prestige + ' (+' + Math.round(f.prestige * 10) + '% gold/XP)</span>');
  if (f.buffs && f.buffs.xpFights > 0) pills.push('<span class="pill">🧪 XP tonic: +50% XP (' + f.buffs.xpFights + ' wins left)</span>');
  if (f.buffs && f.buffs.goldDoubleNext) pills.push('<span class="pill">✨ Golden charm: 2× gold on next win</span>');
  if (f.buffs && f.buffs.suiteFights > 0) pills.push('<span class="pill inn">🛋️ Suite bonus: +25% (' + f.buffs.suiteFights + ' wins left)</span>');
  if (isGilded(f)) pills.push('<span class="pill legendary">✨ Gilded name</span>');
  $('hudBuffs').innerHTML = pills.join('');
  hudRefresh();
  const gearBits = [];
  ['attack', 'strength', 'defense'].forEach(k => { const d = s[k] - f[k]; if (d) gearBits.push('+' + d + ' ' + k.toUpperCase()); });
  if (s.maxHp - f.maxHp) gearBits.push('+' + (s.maxHp - f.maxHp) + ' HP');
  $('hudBreakdown').textContent = gearBits.length ? 'Gear & enchants add: ' + gearBits.join(' · ') + ' — Training raises your base stats.' : 'No gear bonuses yet — visit the Shop.';
}
function fighterCard(f, showPlay) {
  const ownedByOther = f.owner && f.owner !== sessionUser;
  const skillLine = (f.tactics && f.tactics.length) ? '<br><span class="muted small">⚡ ' + f.tactics.map(id => { const sk = skillById(id); return sk ? esc(sk.name) : ''; }).filter(Boolean).join(' · ') + '</span>' : '';
  const setLine = wyrmSetEquipped(f) ? '<br><span class="muted small">🐉 Wyrm set bonus active: +8 ATK, +8 STR, +25 HP</span>' : '';
  return '<div class="fighter"><div><strong>' + gildedName(f) + '</strong>' + ' <span class="muted">Lvl ' + f.level + ' ' + esc(classById(f.charClass).name) + ' · ' + esc(factionById(f.faction).name) + (f.clanName ? ' · [' + esc(f.clanTag) + ']' : '') + (f.atInn ? ' · 🛡️ at Inn' : '') + '</span><br><span class="muted small">🏆 ' + f.fame + ' fame · 🎖️ ' + f.rating + ' rating · 🪙 ' + f.gold + ' gold · PvP ' + f.pvpWins + 'W/' + f.pvpLosses + 'L</span>' + skillLine + setLine + (f.description ? '<br><span class="muted small">“' + esc(f.description) + '”</span>' : '') + (f.owner ? '<br><span class="muted small">by ' + esc(f.owner) + (f.owner === sessionUser ? ' (you)' : '') + '</span>' : '') + '</div>' +
    '<div class="row wrap">' + (showPlay && !ownedByOther ? '<button class="btn primary" data-play="' + f.id + '">PLAY</button>' : '') + '<button class="btn" data-view="' + f.id + '">👁 View</button></div></div>';
}
function viewFighter(id) {
  const f = allFighters().find(x => x.id === id); if (!f) return;
  normalizeFighter(f);
  const s = effectiveStats(f);
  const gear = Object.entries(f.equipped || {}).map(([slot, instanceId]) => {
    const inst = findInstance(f, instanceId); if (!inst) return '';
    const base = shopItem(inst.baseId); if (!base) return '';
    const st = instanceStats(inst);
    const bonus = ['attack', 'strength', 'defense', 'hp'].filter(k => st[k]).map(k => '+' + st[k] + ' ' + k.toUpperCase()).join(', ');
    return '<div class="fighter"><div><strong>' + instanceNameHtml(inst) + '</strong> <span class="muted small">(' + slot + ') ' + bonus + '</span>' + stashRegenLineHtml(inst) + '</div></div>';
  }).filter(Boolean).join('');
  const skillRows = (f.tactics || []).map(id => { const sk = skillById(id); return sk ? '<div class="fighter"><div><strong>⚡ ' + esc(sk.name) + '</strong> <span class="muted small">' + esc(sk.effect) + '</span></div></div>' : ''; }).join('');
  const matLine = f.materials && (f.materials.scrap || f.materials.essence || f.materials.scale)
    ? '<p class="muted small">Materials: ' + ['scrap', 'essence', 'scale'].filter(k => f.materials[k]).map(k => MATERIAL_NAMES[k] + ' ×' + f.materials[k]).join(' · ') + '</p>' : '';
  $('profileBody').innerHTML =
    '<h2>' + gildedName(f) + '</h2>' +
    '<p class="muted">' + esc(classById(f.charClass).name) + ' · ' + esc(factionById(f.faction).name) + (f.clanName ? ' · [' + esc(f.clanTag) + '] ' + esc(f.clanName) : '') + (f.atInn ? ' · 🛡️ at the Inn' : '') + '</p>' +
    (f.description ? '<p>“' + esc(f.description) + '”</p>' : '') +
    '<div class="stat-grid">' +
    '<div>⭐ Level<br><b>' + f.level + '</b></div><div>❤️ HP<br><b>' + f.hp + '/' + s.maxHp + '</b></div><div>⚔️ Attack<br><b>' + s.attack + '</b></div><div>💪 Strength<br><b>' + s.strength + '</b></div><div>🛡️ Defense<br><b>' + s.defense + '</b></div><div>🏆 Fame<br><b>' + f.fame + '</b></div><div>🎖️ Rating<br><b>' + f.rating + '</b></div><div>🪙 Gold<br><b>' + f.gold + '</b></div>' +
    '<div>Arena<br><b>' + f.wins + 'W / ' + f.losses + 'L</b></div><div>PvP<br><b>' + f.pvpWins + 'W / ' + f.pvpLosses + 'L</b></div>' + (f.prestige ? '<div>👑 Prestige<br><b>' + f.prestige + '</b></div>' : '') + '<div>⚡ Turn cap<br><b>' + maxTurnsFor(f) + '</b></div>' +
    '</div>' +
    '<h3>Equipped gear</h3>' + (gear || '<p class="muted">Nothing equipped.</p>') +
    '<h3>Skills (tactics order)</h3>' + (skillRows || '<p class="muted">No skills equipped.</p>') +
    matLine +
    (f.owner ? '<p class="muted small">by ' + esc(f.owner) + (f.owner === sessionUser ? ' (you)' : '') + '</p>' : '');
  $('profileModal').classList.remove('hidden');
}
/* Character privacy (v2.0.0) + auto-link (v2.0.1): the Lobby no longer
   browses the whole board. Logged-in players see their own fighters, plus
   this device's fighters that are still unlinked (auto-link runs on
   login; this is the fallback if a link save failed) — never other
   players' unclaimed fighters. Logged-out visitors see only fighters
   saved in this browser. Everyone else's profile is reachable from the
   Hall of Fame, or from the PvP tab once you have dueled them. */
function lobbyFighters() {
  if (!remoteMode) return state.fighters;
  if (sessionUser) {
    const localIds = new Set(state.fighters.map(f => f.id));
    return remoteFightersCache.filter(f => f.owner === sessionUser || (!f.owner && localIds.has(f.id)));
  }
  return state.fighters;
}
function renderLobby() {
  const list = lobbyFighters();
  $('fighterList').innerHTML = list.length ? list.map(f => fighterCard(f, true)).join('') : '<p class="muted">No fighters yet — create your first one below.</p>';
  $('fighterList').querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', async () => {
    const f = list.find(x => x.id === b.getAttribute('data-play')); if (!f) return;
    state.activeId = f.id; if (!remoteMode) saveLocal(); renderAll();
  }));
  $('fighterList').querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => viewFighter(b.getAttribute('data-view'))));
}
function winChance(me, opp) {
  if (!me || me.hp <= 0) return 0;
  const sims = 16; let wins = 0;
  const copy = Object.assign({}, me);
  for (let i = 0; i < sims; i++) { if (simulateFight(copy, opp, false).won) wins++; }
  return Math.round(wins / sims * 100);
}
function renderOpponents() {
  const me = active();
  const now = Date.now();
  // The Father Time event card (v2.5.1) pins to the TOP of the list
  // while upcoming or live, and is not rendered at all once the event
  // has ended. data-arena keeps the true OPPONENTS index either way.
  const entries = OPPONENTS.map((o, i) => ({ o, i })).filter(e => !e.o.event || eventState(e.o, now) !== 'ended');
  entries.sort((a, b) => (b.o.event ? 1 : 0) - (a.o.event ? 1 : 0));
  $('opponentList').innerHTML = entries.map(({ o, i }) => {
    const t = o.turns || 1;
    const isEvent = !!o.event;
    const evState = isEvent ? eventState(o, now) : 'live';
    const tag = isEvent
      ? (evState === 'live' ? ' <span class="pill">🎆 EVENT — LIVE</span>' : ' <span class="pill">🎄 EVENT</span>')
      : t >= 5 ? ' <span class="pill">☠️ RAID BOSS</span>' : t === 3 ? ' <span class="pill">💀 BOSS</span>' : t === 2 ? ' <span class="pill">⚔️ ELITE</span>' : '';
    const btnCls = t >= 3 ? 'btn danger' : t === 2 ? 'btn elite' : 'btn primary';
    let odds = '';
    if (me && evState === 'live') {
      if (me.hp <= 0) odds = '<br><span class="odds-bad">You are knocked out — heal at the Inn before fighting.</span>';
      else { const c = winChance(me, o); const band = c >= 75 ? ['odds-good', '🟢 Favoured'] : c >= 45 ? ['odds-even', '🟡 Even'] : c >= 20 ? ['odds-risky', '🟠 Risky'] : ['odds-bad', '🔴 Deadly']; odds = '<br><span class="' + band[0] + '">Your odds: ~' + c + '% — ' + band[1] + '</span>'; }
    }
    const fi = me ? fatigueInfo(me, o) : { mult: 1, count: 0 };
    const farm = fi.mult < 1 ? '<br><span class="odds-risky">🌾 Farmed ' + fi.count + '× recently — your gold/XP at ' + Math.round(fi.mult * 100) + '% (resets after 4h away)</span>' : '';
    const flavor = isEvent ? '<br><span class="muted small"><em>Keeper of the Final Hour — he has come to collect the year itself. Beat him while he is here: every win has a 20% chance to drop a random crafting material, and a 10% chance at the 🎆 New Year’s Stash.</em></span>' : '';
    const countdown = isEvent ? '<br><span class="odds-even" data-event-countdown>' + esc(eventCountdownText(o, now)) + '</span>' : '';
    const btn = evState === 'upcoming'
      ? '<button class="btn" disabled>🔒 Not yet — the event has not started</button>'
      : '<button class="' + btnCls + '" data-arena="' + i + '"' + (me && me.atInn ? ' disabled title="Check out of the Inn to fight"' : '') + '>Fight (' + t + (t === 1 ? ' turn' : ' turns') + ')' + (t >= 3 ? ' ⚠️' : '') + '</button>';
    return '<div class="opp' + (isEvent ? ' tier-event' : t === 2 ? ' tier-elite' : t === 3 ? ' tier-boss' : t >= 5 ? ' tier-raid' : '') + '"><strong>' + esc(o.name) + '</strong>' + tag + '<br><span class="muted small">Level ' + o.level + ' · HP ' + o.hp + ' · ATK ' + o.attack + ' / STR ' + o.strength + ' / DEF ' + o.defense + '<br>Reward: ' + o.gold + 'g · ' + o.xp + ' XP · ' + o.fame + ' fame</span>' + flavor + odds + farm + countdown + '<br><br>' + btn + '</div>';
  }).join('');
  document.querySelectorAll('[data-arena]').forEach(b => b.addEventListener('click', () => arenaFight(Number(b.getAttribute('data-arena')))));
}
/* ---------------- Skills UI (v2.5.0, Training pane) ---------------- */
function renderSkills(me) {
  normalizeFighter(me);
  const tac = $('tacticsList');
  if (tac) {
    tac.innerHTML = me.tactics.length ? me.tactics.map((id, i) => {
      const sk = skillById(id); if (!sk) return '';
      const locked = !skillUnlocked(me, sk);
      return '<div class="fighter"><div><strong>' + (i + 1) + '. ⚡ ' + esc(sk.name) + '</strong> <span class="muted small">' + esc(sk.effect) + (locked ? ' · 🔒 locked until level ' + skillUnlockLevel(me, sk) + ' (Prestige benched it)' : '') + '</span></div>' +
        '<div class="row wrap"><button class="btn" data-tac-up="' + id + '"' + (i === 0 ? ' disabled' : '') + '>↑ Earlier</button><button class="btn" data-tac-down="' + id + '"' + (i === me.tactics.length - 1 ? ' disabled' : '') + '>↓ Later</button><button class="btn" data-unequip-skill="' + id + '">Unequip</button></div></div>';
    }).join('') : '<p class="muted">No skills equipped yet — pick up to 3 below. In a fight, your fighter uses the first ready skill in this order each round.</p>';
    tac.querySelectorAll('[data-tac-up]').forEach(b => b.addEventListener('click', () => moveTactic(b.getAttribute('data-tac-up'), -1)));
    tac.querySelectorAll('[data-tac-down]').forEach(b => b.addEventListener('click', () => moveTactic(b.getAttribute('data-tac-down'), 1)));
    tac.querySelectorAll('[data-unequip-skill]').forEach(b => b.addEventListener('click', () => unequipSkill(b.getAttribute('data-unequip-skill'))));
  }
  const list = $('skillList');
  if (!list) return;
  list.innerHTML = SKILLS.map(sk => {
    const unlocked = skillUnlocked(me, sk);
    const equipped = me.skills.includes(sk.id);
    return '<div class="fighter' + (unlocked ? '' : ' skill-locked') + '"><div><strong>⚡ ' + esc(sk.name) + '</strong> <span class="muted small">⏱ ' + sk.cooldown + '-round cooldown</span><br><span class="muted small"><em>' + esc(sk.flavor) + '</em></span><br><span class="muted small">' + esc(sk.effect) + '</span><br><span class="muted small">' + (unlocked ? '✅ Unlocked' : '🔒 ' + skillUnlockText(sk)) + '</span></div>' +
      '<div class="row wrap">' + (equipped ? '<span class="pill">Equipped</span>' : '<button class="btn" data-equip-skill="' + sk.id + '"' + (!unlocked || me.skills.length >= 3 ? ' disabled' : '') + '>Equip</button>' + (!unlocked ? '' : me.skills.length >= 3 ? ' <span class="muted small">3 equipped (max)</span>' : '')) + '</div></div>';
  }).join('');
  list.querySelectorAll('[data-equip-skill]').forEach(b => b.addEventListener('click', () => equipSkill(b.getAttribute('data-equip-skill'))));
}
async function equipSkill(id) {
  const me = active(); const sk = skillById(id); if (!me || !sk) return;
  normalizeFighter(me);
  if (!skillUnlocked(me, sk)) { toast(sk.name + ' unlocks at level ' + skillUnlockLevel(me, sk) + ' for your class.'); return; }
  if (me.skills.includes(id)) return;
  if (me.skills.length >= 3) { toast('You can equip at most 3 skills — unequip one first.'); return; }
  me.skills.push(id); me.tactics.push(id);
  toast('⚡ ' + sk.name + ' equipped (tactics slot ' + me.tactics.length + ').');
  await persistFighter(me); renderAll();
}
async function unequipSkill(id) {
  const me = active(); if (!me) return;
  normalizeFighter(me);
  me.skills = me.skills.filter(x => x !== id);
  me.tactics = me.tactics.filter(x => x !== id);
  await persistFighter(me); renderAll();
}
async function moveTactic(id, dir) {
  const me = active(); if (!me) return;
  normalizeFighter(me);
  const i = me.tactics.indexOf(id); const j = i + dir;
  if (i < 0 || j < 0 || j >= me.tactics.length) return;
  const t = me.tactics[i]; me.tactics[i] = me.tactics[j]; me.tactics[j] = t;
  await persistFighter(me); renderAll();
}
const SLOT_LABELS = { weapon: '⚔️ Weapons', armor: '🛡️ Armor', amulet: '📿 Amulets', boots: '🥾 Boots' };
function renderShop(me) {
  normalizeFighter(me);
  $('shopList').innerHTML = ['weapon', 'armor', 'amulet', 'boots'].map(slot => {
    const items = SHOP.filter(i => i.slot === slot && !i.eventOnly);
    return '<h3 class="shop-group">' + SLOT_LABELS[slot] + '</h3>' + items.map(item => {
      const owned = (me.inventory || []).some(inst => inst && inst.baseId === item.id);
      const bonus = Object.entries(item.bonus).map(([k, v]) => '+' + v + ' ' + k.toUpperCase()).join(', ');
      const eqInst = equippedInstance(me, slot);
      const eqBase = eqInst ? shopItem(eqInst.baseId) : null;
      let cmp = '';
      if (eqInst && eqInst.baseId === item.id) cmp = '<br><span class="muted small">Currently equipped.</span>';
      else if (eqInst && eqBase) {
        const eqStats = instanceStats(eqInst);
        const parts = [];
        ['attack', 'strength', 'defense', 'hp'].forEach(k => { const d = (item.bonus[k] || 0) - (eqStats[k] || 0); if (d) parts.push('<span class="' + (d > 0 ? 'delta-up' : 'delta-down') + '">' + (d > 0 ? '+' : '') + d + ' ' + k.toUpperCase() + '</span>'); });
        cmp = '<br><span class="muted small">Equipped: ' + esc(instanceLabel(eqInst)) + (parts.length ? ' → ' + parts.join(', ') : ' → no stat change') + '</span>';
      }
      const need = item.price - me.gold;
      return '<div class="item' + (item.legendary ? ' legendary' : '') + '"><strong>' + esc(item.name) + '</strong> <span class="muted small">(' + item.slot + ')</span>' + (item.legendary ? ' <span class="pill legendary">🌟 LEGENDARY</span>' : '') + '<br><span class="muted small">' + bonus + ' · ' + item.price + 'g</span>' + cmp + '<br><span class="muted small">🔮 Enchant raises ' + String(primaryBonusKey(item)).toUpperCase() + '</span><br><br>' +
        (owned ? '<span class="pill">Owned</span>' : '<button class="btn" data-buy="' + item.id + '"' + (me.gold < item.price ? ' disabled' : '') + '>Buy — ' + item.price + 'g</button>' + (need > 0 ? ' <span class="muted small">need ' + need + ' more gold</span>' : '')) + '</div>';
    }).join('');
  }).join('');
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyItem(b.getAttribute('data-buy'))));
  const inv = (me.inventory || []).filter(inst => inst && shopItem(inst.baseId));
  $('inventoryList').innerHTML = inv.length ? inv.map(inst => {
    const base = shopItem(inst.baseId);
    const eq = me.equipped && me.equipped[base.slot] === inst.id;
    const st = instanceStats(inst);
    const bonus = ['attack', 'strength', 'defense', 'hp'].filter(k => st[k]).map(k => '+' + st[k] + ' ' + k.toUpperCase()).join(', ');
    const bt = bonusText(inst.bonus);
    return '<div class="fighter"><div><strong>' + instanceNameHtml(inst) + '</strong> <span class="muted small">(' + base.slot + ') ' + bonus + (bt ? ' · rolled: ' + bt : '') + '</span>' + stashRegenLineHtml(inst) + '</div><div class="row wrap"><button class="btn' + (eq ? ' equipped' : '') + '" data-equip="' + inst.id + '">' + (eq ? 'EQUIPPED' : 'Equip') + '</button><button class="btn" data-sell="' + inst.id + '">Sell — ' + instanceSellValue(inst) + 'g</button></div></div>';
  }).join('') : '<p class="muted">Nothing yet — buy something above.</p>';
  document.querySelectorAll('[data-equip]').forEach(b => b.addEventListener('click', () => equipItem(b.getAttribute('data-equip'))));
  document.querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => sellItem(b.getAttribute('data-sell'))));
  renderForge(me);
}
/* ---------------- The Forge (v2.5.0, Shop pane) ---------------- */
function forgeCostText(rarity) {
  const c = FORGE_COSTS[rarity];
  const mats = Object.entries(c.materials).map(([k, v]) => v + ' ' + MATERIAL_NAMES[k]).join(' + ');
  return mats + ' + ' + c.gold + 'g';
}
function canAffordForge(me, rarity) {
  const c = FORGE_COSTS[rarity];
  return me.gold >= c.gold && Object.entries(c.materials).every(([k, v]) => (me.materials[k] || 0) >= v);
}
function payForge(me, rarity) {
  const c = FORGE_COSTS[rarity];
  me.gold -= c.gold;
  Object.entries(c.materials).forEach(([k, v]) => { me.materials[k] -= v; });
}
function renderForge(me) {
  const matEl = $('forgeMaterials');
  if (!matEl) return;
  normalizeFighter(me);
  matEl.textContent = 'Your materials: ' + ['scrap', 'essence', 'scale'].map(k => MATERIAL_NAMES[k] + ' ×' + (me.materials[k] || 0)).join(' · ') + '. Elites drop Scrap, bosses drop Essence, raid bosses drop Wyrm Scales — and sometimes gear.';
  const craft = $('forgeCraft');
  craft.innerHTML = '<p class="muted small">Craft a random item of a slot at a chosen rarity — its bonus stats are rolled fresh:</p>' +
    ['weapon', 'armor', 'amulet', 'boots'].map(slot =>
      '<div class="fighter"><div><strong>' + SLOT_LABELS[slot] + '</strong></div><div class="row wrap">' +
      ['rare', 'epic', 'legendary'].map(r => '<button class="btn" data-forge-craft="' + slot + ':' + r + '"' + (canAffordForge(me, r) ? '' : ' disabled') + '><span class="' + RARITIES[r].cls + '">' + RARITIES[r].name + '</span> — ' + forgeCostText(r) + '</button>').join('') +
      '</div></div>').join('');
  craft.querySelectorAll('[data-forge-craft]').forEach(b => b.addEventListener('click', () => {
    const [slot, rarity] = b.getAttribute('data-forge-craft').split(':');
    forgeCraft(slot, rarity);
  }));
  const list = $('forgeList');
  const inv = (me.inventory || []).filter(inst => inst && shopItem(inst.baseId));
  list.innerHTML = inv.length ? inv.map(inst => {
    const next = RARITY_ORDER[RARITY_ORDER.indexOf(inst.rarity || 'common') + 1];
    const bt = bonusText(inst.bonus);
    return '<div class="fighter"><div><strong>' + instanceNameHtml(inst) + '</strong> <span class="muted small">(' + shopItem(inst.baseId).slot + ')' + (bt ? ' · rolled: ' + bt : '') + '</span>' + stashRegenLineHtml(inst) + '</div>' +
      '<div class="row wrap">' + (next ? '<button class="btn" data-forge-upgrade="' + inst.id + '"' + (canAffordForge(me, next) ? '' : ' disabled') + '>Upgrade to <span class="' + RARITIES[next].cls + '">' + RARITIES[next].name + '</span> — ' + forgeCostText(next) + '</button>' : '<span class="pill legendary">Max rarity</span>') + '</div></div>';
  }).join('') : '<p class="muted">No gear to upgrade yet.</p>';
  list.querySelectorAll('[data-forge-upgrade]').forEach(b => b.addEventListener('click', () => forgeUpgrade(b.getAttribute('data-forge-upgrade'))));
}
async function forgeCraft(slot, rarity) {
  if (busy) return;
  const me = active(); if (!me) return;
  normalizeFighter(me);
  if (!FORGE_COSTS[rarity]) return;
  if (!canAffordForge(me, rarity)) { toast('Not enough materials or gold — crafting ' + RARITIES[rarity].name + ' costs ' + forgeCostText(rarity) + '.'); return; }
  if (!await confirmAsync('Forge a random ' + slot + ' at ' + RARITIES[rarity].name + ' rarity for ' + forgeCostText(rarity) + '? Its bonus stats are rolled fresh.', 'Forge')) return;
  const pool = SHOP.filter(i => i.slot === slot && !i.eventOnly);
  if (!pool.length) return;
  payForge(me, rarity);
  const inst = makeInstance(pickRand(pool).id, rarity);
  me.inventory.push(inst);
  toast('🔨 Forged: ' + instanceLabel(inst) + (bonusText(inst.bonus) ? ' (' + bonusText(inst.bonus) + ')' : '') + '!');
  await persistFighter(me); renderAll();
}
async function forgeUpgrade(instanceId) {
  if (busy) return;
  const me = active(); const inst = me ? findInstance(me, instanceId) : null;
  if (!me || !inst) return;
  normalizeFighter(me);
  const next = RARITY_ORDER[RARITY_ORDER.indexOf(inst.rarity || 'common') + 1];
  if (!next) { toast(instanceLabel(inst) + ' is already Legendary.'); return; }
  if (!canAffordForge(me, next)) { toast('Not enough materials or gold — upgrading to ' + RARITIES[next].name + ' costs ' + forgeCostText(next) + '.'); return; }
  if (!await confirmAsync('Upgrade ' + instanceLabel(inst) + ' to ' + RARITIES[next].name + ' for ' + forgeCostText(next) + '? Its rolled bonus is re-rolled at the new tier (its enchantment is kept).', 'Upgrade')) return;
  payForge(me, next);
  inst.rarity = next;
  inst.bonus = rollRarityBonus(shopItem(inst.baseId), next);
  toast('🔨 Upgraded: ' + instanceLabel(inst) + (bonusText(inst.bonus) ? ' (' + bonusText(inst.bonus) + ')' : '') + '!');
  await persistFighter(me); renderAll();
}
function renderInn(me) {
  $('innStatus').textContent = me.atInn ? 'You are checked in: fully protected from PvP duels. Resting again (Extend Stay) refills HP and turns for another 10 gold.' : 'You are out in the arena: other players can challenge you. Resting costs 10 gold: full heal, turns refilled, and PvP protection while checked in.';
  $('btnInnRest').textContent = me.atInn ? 'Extend Stay — 10 gold (refill heal + turns)' : 'Rest at the Inn — 10 gold (heal + safety)';
  $('btnInnLeave').disabled = !me.atInn;
  $('btnSuite').disabled = me.atInn;
}
function renderClan(me) {
  $('clanInfo').innerHTML = me.clanName ? '<p>You lead <strong>[' + esc(me.clanTag) + '] ' + esc(me.clanName) + '</strong>.</p>' : '<p class="muted">No clan yet. Found one for 200 gold and your tag shows on the rank board.</p>';
  $('clanForm').classList.toggle('hidden', Boolean(me.clanName));
  renderRaids(me);
}
/* ---------------- Clan raids UI (v2.5.0) ----------------
   Remote mode: the server owns the raid (GET/POST /raids) — this renders
   from a small cache and refetches after actions. Local mode: one
   device-local raid in localStorage, rolled with identical numbers. */
let raidCache = { clanTag: null, data: null, loading: false };
const LOCAL_RAID_KEY = 'arenascape_local_raid';
function raidTimeMs(s) {
  if (!s) return 0;
  const str = String(s);
  return Date.parse(str.includes('T') ? str : str.replace(' ', 'T') + 'Z') || 0;
}
function raidEndsText(raid) {
  const left = raidTimeMs(raid.endsAt) - Date.now();
  if (left <= 0) return 'ended';
  const h = Math.floor(left / 3600000), d = Math.floor(h / 24);
  return 'ends in ' + (d > 0 ? d + 'd ' + (h % 24) + 'h' : h > 0 ? h + 'h ' + Math.floor((left % 3600000) / 60000) + 'm' : Math.max(1, Math.floor(left / 60000)) + 'm');
}
function loadLocalRaid() {
  try { const r = JSON.parse(localStorage.getItem(LOCAL_RAID_KEY)); if (r && typeof r === 'object') return r; } catch (e) {}
  return null;
}
function saveLocalRaid(r) {
  try { if (r) localStorage.setItem(LOCAL_RAID_KEY, JSON.stringify(r)); else localStorage.removeItem(LOCAL_RAID_KEY); } catch (e) {}
}
function localRaidView() {
  const r = loadLocalRaid();
  if (!r) return { active: null, latest: null };
  if (r.status === 'active' && Date.now() > raidTimeMs(r.ends_at)) { r.status = 'expired'; saveLocalRaid(r); }
  // Map the stored row to the same camelCase view shape the server returns.
  const view = { id: r.id, clanTag: r.clan_tag, bossId: r.boss_id, bossName: r.boss_name, maxHp: r.max_hp, hp: r.hp, startedAt: r.started_at, endsAt: r.ends_at, contributors: r.contributors || {}, status: r.status };
  return { active: r.status === 'active' ? view : null, latest: view };
}
function raidContribList(raid) {
  return Object.entries(raid.contributors || {}).map(([fid, c]) => ({ fighterId: fid, name: c.name || 'Unknown', damage: c.damage || 0 })).sort((a, b) => b.damage - a.damage);
}
function renderRaids(me) {
  const box = $('raidSection');
  if (!box) return;
  normalizeFighter(me);
  if (!me.clanName || !me.clanTag) {
    box.innerHTML = '<p class="muted">Raids are a clan activity — found or join a clan above, then your clan can summon a raid boss together. Starting a raid costs the starter ' + RAID_FEE + ' gold; the whole clan chips away at one shared health bar for up to 72 hours.</p>';
    return;
  }
  if (remoteMode) {
    if (raidCache.clanTag !== me.clanTag) {
      raidCache = { clanTag: me.clanTag, data: null, loading: false };
    }
    if (!raidCache.data && !raidCache.loading) {
      raidCache.loading = true;
      const tag = me.clanTag;
      api('/raids?clanTag=' + encodeURIComponent(tag)).then(d => {
        if (raidCache.clanTag === tag) { raidCache.data = d; raidCache.loading = false; const m = active(); if (m) renderClan(m); }
      }).catch(() => { raidCache.loading = false; });
      box.innerHTML = '<p class="muted">Loading your clan’s raid…</p>';
      return;
    }
    if (!raidCache.data) { box.innerHTML = '<p class="muted">Loading your clan’s raid…</p>'; return; }
    paintRaidSection(me, raidCache.data);
    return;
  }
  paintRaidSection(me, localRaidView());
}
function paintRaidSection(me, data) {
  const box = $('raidSection');
  if (!box) return;
  const active = data && data.active;
  const latest = data && data.latest;
  let html = '';
  if (latest && !active) {
    html += '<p class="muted small">Last raid: <strong>' + esc(latest.bossName) + '</strong> — ' + (latest.status === 'dead' ? '☠️ slain by your clan!' : '⏰ expired with ' + latest.hp.toLocaleString() + ' HP left.') + '</p>';
  }
  if (active) {
    const contribs = raidContribList(active);
    const total = contribs.reduce((a, c) => a + c.damage, 0);
    const mine = contribs.find(c => c.fighterId === me.id);
    const myShare = mine && total > 0 ? Math.round(mine.damage / total * 100) : 0;
    const pct = active.maxHp ? Math.max(0, Math.min(100, active.hp / active.maxHp * 100)) : 0;
    html += '<h4>☠️ ' + esc(active.bossName) + ' — clan raid in progress</h4>' +
      '<div class="meter raid-meter"><div style="width:' + pct + '%"></div></div>' +
      '<p class="muted small">' + active.hp.toLocaleString() + ' / ' + active.maxHp.toLocaleString() + ' HP · ' + raidEndsText(active) + ' · reward pool ' + RAID_REWARDS.gold + 'g + ' + RAID_REWARDS.fame + ' fame + ' + RAID_REWARDS.scale + ' 🐉 split by damage share</p>' +
      '<p class="muted small">Your damage: <strong>' + (mine ? mine.damage.toLocaleString() : '0') + '</strong>' + (mine ? ' (' + myShare + '% share)' : '') + '</p>' +
      (contribs.length ? '<p class="muted small">Top contributors: ' + contribs.slice(0, 5).map(c => esc(c.name) + ' — ' + c.damage.toLocaleString() + (total > 0 ? ' (' + Math.round(c.damage / total * 100) + '%)' : '')).join(' · ') + '</p>' : '<p class="muted small">No hits yet — be the first.</p>');
    let reason = '';
    if (me.atInn) reason = 'You are at the Inn — check out to raid.';
    else if (me.hp <= 0) reason = 'You are knocked out — heal first.';
    else if (me.turns < 1) reason = 'No turns left.';
    html += '<div class="row wrap"><button id="btnRaidHit" class="btn danger" ' + (reason ? 'disabled' : '') + '>⚔️ Raid Hit (1 turn)</button>' + (reason ? '<span class="muted small">' + reason + '</span>' : '<span class="muted small">Up to 5 attack rounds vs the boss — and it hits back once.</span>') + '</div>';
    box.innerHTML = html;
    const btn = $('btnRaidHit');
    if (btn) btn.addEventListener('click', raidHit);
    return;
  }
  html += '<p class="muted small">Summon a raid boss for your clan: one shared health bar, up to 72 hours, everyone’s hits count. On the kill, ' + RAID_REWARDS.gold + ' gold, ' + RAID_REWARDS.fame + ' fame and ' + RAID_REWARDS.scale + ' 🐉 Wyrm Scales split by damage share. The starter pays the ' + RAID_FEE + 'g summoning fee.</p>' +
    '<div class="row wrap">' + Object.values(RAID_BOSSES).map(b =>
      '<button class="btn danger" data-raid-start="' + b.id + '"' + (me.gold < RAID_FEE ? ' disabled' : '') + '>Summon ' + esc(b.name) + ' — ' + b.maxHp.toLocaleString() + ' HP · ' + RAID_FEE + 'g</button>').join('') +
    (me.gold < RAID_FEE ? '<span class="muted small">You need ' + (RAID_FEE - me.gold) + ' more gold to summon a raid.</span>' : '') + '</div>';
  box.innerHTML = html;
  box.querySelectorAll('[data-raid-start]').forEach(b => b.addEventListener('click', () => startRaid(b.getAttribute('data-raid-start'))));
}
function showRaidLog(lines) {
  const el = $('raidLog');
  if (!el) return;
  el.classList.remove('hidden');
  el.textContent = lines.join('\n');
  try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}
/* Local-mode raid rolls — identical numbers to the Worker's. */
function raidHitDamage(f, boss) {
  const eff = effectiveStats(f);
  let total = 0;
  for (let i = 0; i < 5; i++) {
    if (Math.random() * 20 + eff.attack > Math.random() * 20 + boss.defense) {
      total += Math.max(1, Math.round(eff.strength * (0.5 + Math.random()) - boss.defense * 0.35));
    }
  }
  return total;
}
function raidBossDamage(f, boss) {
  const eff = effectiveStats(f);
  if (Math.random() * 20 + boss.attack > Math.random() * 20 + eff.defense) {
    return Math.max(1, Math.round(boss.strength * (0.5 + Math.random()) - eff.defense * 0.35));
  }
  return 0;
}
async function startRaid(bossId) {
  if (busy) return;
  const me = active(); const boss = RAID_BOSSES[bossId]; if (!me || !boss) return;
  normalizeFighter(me);
  if (!me.clanTag) { toast('You need a clan to start a raid.'); return; }
  if (me.gold < RAID_FEE) { toast('Summoning a raid costs ' + RAID_FEE + ' gold — you have ' + me.gold + '.'); return; }
  if (!await confirmAsync('Summon ' + boss.name + ' (' + boss.maxHp.toLocaleString() + ' HP) for your clan [' + me.clanTag + '] for ' + RAID_FEE + ' gold? Your clan has 72 hours to bring it down together.', 'Summon')) return;
  if (remoteMode) {
    setBusy(true);
    try {
      const data = await api('/raids', { method: 'POST', body: JSON.stringify({ fighterId: me.id, bossId }) });
      raidCache.data = { active: data.raid, latest: data.raid };
      toast('☠️ ' + boss.name + ' has been summoned for [' + me.clanTag + ']!');
      await refreshRemote();
    } catch (e) { toast(e.message); }
    finally { setBusy(false); }
    renderAll();
    return;
  }
  const view = localRaidView();
  if (view.active) { toast('Your clan already has an active raid.'); return; }
  me.gold -= RAID_FEE;
  const now = Date.now();
  saveLocalRaid({
    id: 'local_' + now.toString(36), clan_tag: me.clanTag, boss_id: boss.id, boss_name: boss.name,
    max_hp: boss.maxHp, hp: boss.maxHp,
    started_at: new Date(now).toISOString(), ends_at: new Date(now + RAID_DURATION_MS).toISOString(),
    contributors: {}, status: 'active'
  });
  toast('☠️ ' + boss.name + ' has been summoned for [' + me.clanTag + ']!');
  saveLocal();
  renderAll();
}
async function raidHit() {
  if (busy) return;
  const me = active(); if (!me) return;
  normalizeFighter(me);
  if (me.atInn) { toast('You are checked in at the Red Dragon Inn — check out to raid.'); return; }
  if (me.hp <= 0) { toast('You are knocked out — rest at the Red Dragon Inn first.'); return; }
  if (remoteMode) {
    const active = raidCache.data && raidCache.data.active;
    if (!active) { toast('No active raid.'); return; }
    setBusy(true);
    try {
      const data = await api('/raids/' + encodeURIComponent(active.id) + '/hit', { method: 'POST', body: JSON.stringify({ fighterId: me.id }) });
      raidCache.data = { active: data.raid.status === 'active' ? data.raid : null, latest: data.raid };
      const lines = ['⚔️ You hit ' + data.raid.bossName + ' for ' + data.dealt + ' damage! (' + data.raid.hp.toLocaleString() + ' HP left)'];
      lines.push(data.bossDamage > 0 ? '💥 ' + data.raid.bossName + ' hits back for ' + data.bossDamage + '.' : '🛡️ ' + data.raid.bossName + '’s counterattack misses you.');
      if (data.killed) {
        lines.push('☠️ ' + data.raid.bossName + ' IS SLAIN! Your share of the spoils: +' + (data.rewards ? data.rewards.gold : 0) + ' gold, +' + (data.rewards ? data.rewards.fame : 0) + ' fame, +' + (data.rewards ? data.rewards.scale : 0) + ' 🐉 Wyrm Scale.');
      }
      await refreshRemote();
      renderAll();
      showRaidLog(lines);
    } catch (e) { toast(e.message); }
    finally { setBusy(false); }
    return;
  }
  // Local mode: same numbers, device-local raid.
  const raid = loadLocalRaid();
  if (!raid || raid.status !== 'active') { toast('No active raid.'); return; }
  if (Date.now() > raidTimeMs(raid.ends_at)) { raid.status = 'expired'; saveLocalRaid(raid); toast('The raid has expired.'); renderAll(); return; }
  if (raid.clan_tag !== me.clanTag) { toast('That raid belongs to another clan.'); return; }
  const boss = RAID_BOSSES[raid.boss_id]; if (!boss) return;
  const contrib = raid.contributors[me.id] || { name: me.name, damage: 0, lastHit: 0 };
  if (contrib.lastHit && Date.now() - contrib.lastHit < 2000) { toast('Too fast: raid hits are limited to one every 2 seconds.'); return; }
  if (!spendTurns(me, 1)) { renderAll(); return; }
  const dealt = Math.min(raidHitDamage(me, boss), raid.hp);
  const back = raidBossDamage(me, boss);
  me.hp = Math.max(0, me.hp - back);
  raid.hp -= dealt;
  contrib.name = me.name; contrib.damage += dealt; contrib.lastHit = Date.now();
  raid.contributors[me.id] = contrib;
  const lines = ['⚔️ You hit ' + raid.boss_name + ' for ' + dealt + ' damage! (' + raid.hp.toLocaleString() + ' HP left)'];
  lines.push(back > 0 ? '💥 ' + raid.boss_name + ' hits back for ' + back + '.' : '🛡️ ' + raid.boss_name + '’s counterattack misses you.');
  let killed = false;
  if (raid.hp <= 0) {
    killed = true;
    raid.hp = 0; raid.status = 'dead';
    const contribs = raidContribList(raid);
    const total = contribs.reduce((a, c) => a + c.damage, 0) || 1;
    contribs.forEach(c => {
      const target = state.fighters.find(f => f.id === c.fighterId);
      if (!target) return;
      normalizeFighter(target);
      target.gold += Math.floor(RAID_REWARDS.gold * c.damage / total);
      target.fame += Math.floor(RAID_REWARDS.fame * c.damage / total);
      target.materials.scale += Math.floor(RAID_REWARDS.scale * c.damage / total);
    });
    const myShare = Math.floor(RAID_REWARDS.gold * contrib.damage / total);
    const myFame = Math.floor(RAID_REWARDS.fame * contrib.damage / total);
    const myScale = Math.floor(RAID_REWARDS.scale * contrib.damage / total);
    lines.push('☠️ ' + raid.boss_name + ' IS SLAIN! Your share of the spoils: +' + myShare + ' gold, +' + myFame + ' fame, +' + myScale + ' 🐉 Wyrm Scale.');
  }
  saveLocalRaid(raid);
  saveLocal();
  renderAll();
  showRaidLog(lines);
}

/* ---------------- Gold sinks: Upgrades tab ---------------- */
const CONSUMABLES = {
  draught: { name: '🧪 Healing Draught', price: 25 },
  tonic: { name: '⚗️ XP Tonic', price: 100 },
  charm: { name: '✨ Golden Charm', price: 150 }
};
function renderUpgrades(me) {
  normalizeFighter(me);
  $('upTurnsInfo').textContent = 'Turns: ' + me.turns + ' / ' + maxTurnsFor(me) + ' max (base ' + MAX_TURNS + ' + ' + (me.turnCapBonus || 0) + ' bought). Regen: 1 per 5 minutes, up to your max.';
  const capBtn = $('btnTurnCap');
  if ((me.turnCapBonus || 0) >= 8) { capBtn.textContent = 'Buy +1 Max Turn — MAXED (+8)'; capBtn.disabled = true; }
  else { capBtn.textContent = 'Buy +1 Max Turn — ' + turnCapCost(me) + ' gold'; capBtn.disabled = me.gold < turnCapCost(me); }
  const missing = maxTurnsFor(me) - me.turns;
  $('upRefillInfo').textContent = missing <= 0 ? 'You are at full turns.' : 'Refill: 40 gold per turn — ' + missing + ' missing (' + (missing * 40) + ' gold for all).';
  $('btnRefillOne').disabled = me.gold < 40 || missing <= 0;
  $('btnRefillAll').disabled = me.gold < 40 || missing <= 0;
  Object.keys(CONSUMABLES).forEach(k => {
    $('cnt-' + k).textContent = (me.potions && me.potions[k]) || 0;
    document.querySelector('[data-buy-consumable="' + k + '"]').disabled = me.gold < CONSUMABLES[k].price;
    document.querySelector('[data-use-consumable="' + k + '"]').disabled = !(me.potions && me.potions[k] > 0);
  });
  const inv = (me.inventory || []).filter(inst => inst && shopItem(inst.baseId));
  $('enchantList').innerHTML = inv.length ? inv.map(inst => {
    const base = shopItem(inst.baseId);
    const lvl = inst.enchant || 0;
    const pk = primaryBonusKey(base);
    const cost = 250 * (lvl + 1);
    let total = 0; for (let l = lvl; l < 10; l++) total += 250 * (l + 1);
    return '<div class="fighter"><div><strong>' + instanceNameHtml(inst) + '</strong> <span class="muted small">each level adds +1 ' + String(pk).toUpperCase() + (lvl >= 10 ? ' · MAXED' : ' · next level ' + cost + 'g · total to max: ' + total + 'g') + '</span>' + stashRegenLineHtml(inst) + '</div>' +
      (lvl >= 10 ? '<span class="pill">MAX +10</span>' : '<button class="btn" data-enchant="' + inst.id + '"' + (me.gold < cost ? ' disabled' : '') + '>Enchant — ' + cost + 'g</button>') + '</div>';
  }).join('') : '<p class="muted">No gear yet — buy something in the Shop first.</p>';
  document.querySelectorAll('[data-enchant]').forEach(b => b.addEventListener('click', () => enchantItem(b.getAttribute('data-enchant'))));
  $('prestigeInfo').innerHTML = 'Prestige level: <strong>' + (me.prestige || 0) + '</strong> (+' + Math.round((me.prestige || 0) * 10) + '% gold &amp; XP on arena wins and training). ' + (me.level >= 10 ? 'You can prestige now: reset to level 1 with base stats, but keep your gold, gear, enchants, clan and fame — and gain a permanent +10% gold/XP, stacking every prestige.' : 'Reach level 10 to prestige: reset to level 1, keep gold/gear/clan/fame, gain a permanent +10% gold &amp; XP (stacks).');
  $('btnPrestige').disabled = me.level < 10;
  $('gildInfo').textContent = isGilded(me) ? 'Your name is gilded until ' + new Date(me.gildedUntil).toLocaleString() + '.' : 'Gild your name on the rank board, lobby and rival list for 7 days.';
  $('btnGild').disabled = me.gold < 500 || isGilded(me);
}
async function enchantItem(instanceId) {
  const me = active(); const inst = me ? findInstance(me, instanceId) : null; if (!me || !inst) return;
  normalizeFighter(me);
  const lvl = inst.enchant || 0;
  if (lvl >= 10) { toast(instanceLabel(inst) + ' is fully enchanted (+10).'); return; }
  const cost = 250 * (lvl + 1);
  if (me.gold < cost) { toast('Not enough gold to enchant.'); return; }
  me.gold -= cost; inst.enchant = lvl + 1;
  toast(instanceLabel(inst) + ' enchanted to +' + (lvl + 1) + '!');
  await persistFighter(me); renderAll();
}
function rankedBoard() {
  const players = allFighters().map(f => ({ id: f.id, name: f.name, level: f.level, fame: f.fame, rating: f.rating, charClass: classById(f.charClass).name, clanTag: f.clanTag, pvpWins: f.pvpWins, pvpLosses: f.pvpLosses, player: true, gilded: isGilded(f) }));
  return players.sort((a, b) => b.rating - a.rating || b.fame - a.fame);
}
function boardTable(rows, includeLegends, includeView) {
  let all = rows.slice();
  if (includeLegends) all = all.concat(LEGENDS.map(l => ({ name: l.name, level: l.level, fame: l.fame, rating: l.rating, charClass: 'Legend', clanTag: null, pvpWins: '-', pvpLosses: '-', player: false }))).sort((a, b) => b.rating - a.rating || b.fame - a.fame);
  if (!all.length) return '<p class="muted">No fighters on the board yet.</p>';
  return '<table><tr><th>#</th><th>Fighter</th><th>Lvl</th><th>Class</th><th>Clan</th><th>Rating</th><th>Fame</th><th>PvP</th>' + (includeView ? '<th></th>' : '') + '</tr>' +
    all.map((r, i) => '<tr><td>' + (i + 1) + (i === 0 ? ' 👑' : '') + '</td><td>' + (r.gilded ? '<span class="gilded">' + esc(r.name) + ' ✨</span>' : esc(r.name)) + (r.player ? '' : ' <span class="muted">(legend)</span>') + '</td><td>' + r.level + '</td><td>' + esc(r.charClass) + '</td><td>' + (r.clanTag ? '[' + esc(r.clanTag) + ']' : '—') + '</td><td>' + r.rating + '</td><td>' + r.fame + '</td><td>' + r.pvpWins + 'W/' + r.pvpLosses + 'L</td>' + (includeView ? '<td>' + (r.player && r.id ? '<button class="btn" data-view="' + r.id + '">👁 View</button>' : '') + '</td>' : '') + '</tr>').join('') + '</table>';
}
function pvpBlockReason(me, defender) {
  if (defender.level < 3) return defender.name + ' is under new-fighter protection (below level 3) and cannot be dueled yet.';
  if (Math.abs(me.level - defender.level) > 5) return 'Duels are limited to fighters within 5 levels of you (you are level ' + me.level + ', ' + defender.name + ' is level ' + defender.level + ').';
  return null;
}
/* Scouted fighters (v2.0.0): a rival's profile unlocks once you have a
   completed PvP match against them — win or lose, attacker or defender.
   Remote mode asks the server for the active fighter's PvP opponent names
   (cached per fighter); local mode reads them from this browser's history. */
let scoutedCache = { fighterId: null, names: new Set() };
function scoutedNames(me) {
  if (!remoteMode) {
    return new Set(state.history.filter(h => h.type === 'pvp' && h.opponent).map(h => h.opponent));
  }
  if (scoutedCache.fighterId !== me.id) {
    scoutedCache = { fighterId: me.id, names: new Set() };
    const id = me.id;
    api('/pvp/opponents?fighterId=' + encodeURIComponent(id)).then(d => {
      if (scoutedCache.fighterId === id && d && Array.isArray(d.opponents)) {
        scoutedCache.names = new Set(d.opponents);
        const m = active(); if (m && m.id === id) renderPvp(m);
      }
    }).catch(() => {});
  }
  return scoutedCache.names;
}
function renderPvp(me) {
  const scouted = scoutedNames(me);
  const rivals = allFighters().filter(f => f.id !== me.id);
  $('rivalList').innerHTML = rivals.length ? rivals.map(f =>
    '<div class="fighter"><div><strong>' + gildedName(f) + '</strong> <span class="muted small">Lvl ' + f.level + ' ' + esc(classById(f.charClass).name) + ' · PvP ' + f.pvpWins + 'W/' + f.pvpLosses + 'L' + (f.atInn ? ' · 🛡️ at Inn (protected)' : '') + (f.level < 3 ? ' · 🌱 new-fighter protection' : '') + '</span></div>' +
    '<span class="row wrap"><button class="btn" data-duel="' + f.id + '"' + (f.atInn || pvpBlockReason(me, f) ? ' disabled' : '') + '>Duel (2 turns)</button>' + (scouted.has(f.name) ? '<button class="btn" data-view="' + f.id + '">👁 View</button>' : '') + '</span></div>').join('') : '<p class="muted">No rivals yet — add a profile below, or (in remote mode) wait for other players to join.</p>';
  $('rivalList').querySelectorAll('[data-duel]').forEach(b => b.addEventListener('click', () => pvpDuel(b.getAttribute('data-duel'))));
  $('rivalList').querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => viewFighter(b.getAttribute('data-view'))));
  $('rankBoard').innerHTML = boardTable(rankedBoard(), false);
}
function renderHall() {
  // Hall of Fame fighters are public figures: full profiles stay viewable here.
  $('hallList').innerHTML = boardTable(rankedBoard(), true, true);
  $('hallList').querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => viewFighter(b.getAttribute('data-view'))));
}
function renderHistory() {
  $('historyList').innerHTML = state.history.length ? state.history.map(h => '<div class="fighter"><div>' + esc(h.text) + '</div><span class="muted small">' + esc(h.when || '') + '</span></div>').join('') : '<p class="muted">No bouts yet.</p>';
}

/* ---------------- Arena drops (v2.5.0) ----------------
   Elites, bosses and raid-tier bosses drop crafting materials on every
   win, and sometimes a gear instance. Mirrored by the Worker
   (srvRollDrops) so remote and local wins pay out identically. */
function opponentTier(opp) { const t = opp.turns || 1; return t >= 5 ? 'raid' : t === 3 ? 'boss' : t === 2 ? 'elite' : 'normal'; }
function weightedRarity(table) {
  let total = 0; table.forEach(([, w]) => { total += w; });
  let roll = Math.random() * total;
  for (const [r, w] of table) { roll -= w; if (roll <= 0) return r; }
  return table[table.length - 1][0];
}
function rollDropGear(tier) {
  let pool, table;
  if (tier === 'elite') { pool = SHOP.filter(i => !i.legendary && !i.eventOnly); table = [['common', 50], ['rare', 35], ['epic', 15]]; }
  else if (tier === 'boss') { pool = SHOP.filter(i => !i.eventOnly); table = [['common', 30], ['rare', 40], ['epic', 25], ['legendary', 5]]; }
  else { pool = SHOP.filter(i => !i.eventOnly); table = [['rare', 30], ['epic', 40], ['legendary', 30]]; }
  const item = pickRand(pool);
  return makeInstance(item.id, weightedRarity(table));
}
function rollDrops(opp) {
  const mats = { scrap: 0, essence: 0, scale: 0 };
  let gear = null, stash = null;
  // Father Time (v2.5.1): his own event branch, keyed by name and
  // checked FIRST — he must never fall into the generic 5-turn raid
  // branch below (guaranteed Scale + Essence + 50% gear). On a win:
  // one 20% roll for a single random material, and an independent 10%
  // roll for the New Year's Stash (a legendary instance carrying its
  // own 10-30 turn-regen roll). No other gear drops from him.
  if (opp.name === 'Father Time') {
    if (Math.random() < 0.20) mats[pickRand(['scrap', 'essence', 'scale'])] = 1;
    if (Math.random() < 0.10) { stash = makeInstance('new-year-stash', 'legendary'); stash.regen = randInt(10, 30); }
    return { materials: mats, gear, stash };
  }
  const tier = opponentTier(opp);
  if (tier === 'elite') { mats.scrap = randInt(1, 2); if (Math.random() < 0.15) gear = rollDropGear(tier); }
  else if (tier === 'boss') { mats.essence = randInt(1, 2); if (Math.random() < 0.30) gear = rollDropGear(tier); }
  else if (tier === 'raid') { mats.scale = 1; mats.essence = randInt(1, 2); if (Math.random() < 0.50) gear = rollDropGear(tier); }
  return { materials: mats, gear, stash };
}
function applyDrops(f, opp, log) {
  normalizeFighter(f);
  const drops = rollDrops(opp);
  ['scrap', 'essence', 'scale'].forEach(k => {
    if (drops.materials[k] > 0) { f.materials[k] += drops.materials[k]; log.push('🎁 Loot: +' + drops.materials[k] + ' ' + MATERIAL_NAMES[k] + '.'); }
  });
  if (drops.gear) {
    f.inventory.push(drops.gear);
    const bt = bonusText(drops.gear.bonus);
    log.push('🎁 Loot drop: ' + instanceLabel(drops.gear) + (bt ? ' (' + bt + ')' : '') + ' — added to your inventory!');
  }
  if (drops.stash) {
    f.inventory.push(drops.stash);
    const pct = instanceRegenPct(drops.stash);
    log.push('🎆 EVENT DROP! ' + instanceLabel(drops.stash) + ' — ⏱ turns regenerate ' + pct + '% faster while equipped!' + (pct >= 30 ? ' 🎉 MAX ROLL!' : ''));
  }
  return drops;
}

/* ---------------- Actions ---------------- */
async function arenaFight(idx) {
  if (busy) return;
  const me = active(); if (!me) return;
  if (me.atInn) { toast('You are checked in at the Red Dragon Inn — check out to fight.'); return; }
  if (me.hp <= 0) { toast('You are knocked out — rest at the Red Dragon Inn first.'); return; }
  const opp = OPPONENTS[idx];
  const t = opp.turns || 1;
  // Local mode enforces the Father Time window with the device clock
  // (remote mode lets the server gate it — its clock is the real one).
  if (!remoteMode && opp.event && eventState(opp, Date.now()) !== 'live') {
    toast(eventState(opp, Date.now()) === 'upcoming'
      ? 'Father Time has not arrived yet — the event starts Dec 25 at 8:00 AM Eastern.'
      : 'The Father Time event has ended.');
    return;
  }
  if (t >= 2 && !await confirmAsync('Fight ' + opp.name + '? This costs ' + t + ' turns.\n' + opp.name + ': Lvl ' + opp.level + ' · HP ' + opp.hp + ' · ATK ' + opp.attack + ' / STR ' + opp.strength + ' / DEF ' + opp.defense + '.', 'Fight')) return;
  if (remoteMode) { await arenaFightRemote(idx, opp, t); return; }
  const lvlBefore = me.level;
  if (!spendTurns(me, t)) { renderAll(); return; }
  const r = simulateFight(me, opp, false);
  const log = r.log.slice();
  me.hp = r.attackerHpLeft;
  if (r.won) {
    me.wins++;
    normalizeFighter(me);
    // Diminishing returns (v1.6.0): repeated wins vs the same opponent taper
    // gold & XP — 100% for wins 1-3, 75% for 4-6, 50% for 7-10, 25% after
    // that. Fame is never tapered. An opponent's counter resets after 4
    // hours without a win against them.
    const fe = fatigueInfo(me, opp);
    let g = Math.round(opp.gold * fe.mult), x = Math.round(opp.xp * fe.mult);
    me.fatigue[opp.name] = { count: fe.count + 1, last: Date.now() };
    const notes = [];
    if (fe.mult < 1) notes.push('🌾 Diminishing returns: ' + opp.name + ' is farmed out — gold & XP at ' + Math.round(fe.mult * 100) + '% (win #' + (fe.count + 1) + ' in the recent window; resets after 4h away).');
    if (me.buffs.goldDoubleNext) { g *= 2; me.buffs.goldDoubleNext = false; notes.push('✨ Golden Charm doubled the gold!'); }
    if (me.buffs.suiteFights > 0) { g = Math.round(g * 1.25); x = Math.round(x * 1.25); me.buffs.suiteFights--; notes.push('🛋️ Luxury Suite bonus: +25% gold & XP.'); }
    if (me.buffs.xpFights > 0) { x = Math.round(x * 1.5); me.buffs.xpFights--; notes.push('🧪 XP Tonic: +50% XP.'); }
    const pm = prestigeMult(me);
    if (pm > 1) { g = Math.round(g * pm); x = Math.round(x * pm); notes.push('👑 Prestige bonus applied (+' + Math.round(me.prestige * 10) + '%).'); }
    me.gold += g; me.fame += opp.fame;
    log.push('🏆 Victory! +' + g + ' gold, +' + opp.fame + ' fame, +' + x + ' XP.');
    notes.forEach(n => log.push(n));
    gainXp(me, x, log);
    applyDrops(me, opp, log);
  } else { me.losses++; log.push('💀 Defeat. Heal at the Red Dragon Inn and try a weaker opponent.'); }
  await recordFight(me, { type: 'arena', opponent: opp.name, won: r.won, text: (r.won ? 'Beat ' : 'Lost to ') + opp.name + ' in ' + r.rounds + ' rounds', when: new Date().toLocaleString() });
  if (!remoteMode) { /* recordFight already saved */ }
  if (me.level > lvlBefore) toast('⭐ Level up! ' + me.name + ' is now level ' + me.level + ' — fully healed.');
  renderAll();
  showArenaRecap(idx, t, log);
}
function showArenaRecap(idx, t, log) {
  const foughtBtn = document.querySelector('[data-arena="' + idx + '"]');
  showInlineLog(foughtBtn ? foughtBtn.closest('.opp') : null, log.join('\n'));
  const recap = document.querySelector('.inline-recap');
  if (recap) {
    const b = document.createElement('button');
    b.className = 'btn primary'; b.setAttribute('data-rematch', String(idx));
    b.textContent = '↻ Rematch (' + t + (t === 1 ? ' turn' : ' turns') + ')';
    b.addEventListener('click', () => arenaFight(idx));
    recap.appendChild(document.createElement('br'));
    recap.appendChild(b);
  }
}
/* Remote mode (v2.0.0): the server rolls the bout and applies the result —
   the client just renders the returned fighter and recap. No local sim, no
   client-side fight logging (the server already wrote the log row). */
async function arenaFightRemote(idx, opp, t) {
  const me = active(); if (!me) return;
  const lvlBefore = me.level;
  setBusy(true);
  let data;
  try {
    data = await api('/arena/fight', { method: 'POST', body: JSON.stringify({ fighterId: me.id, opponentName: opp.name }) });
  } catch (e) {
    toast(e.message);
    return;
  } finally { setBusy(false); }
  if (!data || !data.fighter || !Array.isArray(data.log)) { toast('The arena returned an unexpected result — try again.'); return; }
  state.history.unshift({ type: 'arena', opponent: opp.name, won: data.won, text: (data.won ? 'Beat ' : 'Lost to ') + opp.name + ' in ' + data.rounds + ' rounds', when: new Date().toLocaleString() });
  state.history = state.history.slice(0, 50);
  await refreshRemote();
  const updated = active();
  if (updated && updated.level > lvlBefore) toast('⭐ Level up! ' + updated.name + ' is now level ' + updated.level + ' — fully healed.');
  showArenaRecap(idx, t, data.log);
}
async function buyItem(id) {
  if (busy) return;
  const me = active(); const item = SHOP.find(i => i.id === id); if (!me || !item) return;
  normalizeFighter(me);
  if (me.gold < item.price) { toast('Not enough gold — you need ' + (item.price - me.gold) + ' more.'); return; }
  if (item.price >= 500 && !await confirmAsync('Buy ' + item.name + ' for ' + item.price + ' gold?', 'Buy')) return;
  me.gold -= item.price; me.inventory.push(makeInstance(item.id, 'common')); toast('Bought ' + item.name + ' — equip it from your Inventory below.');
  await persistFighter(me); renderAll();
}
async function equipItem(instanceId) {
  const me = active(); const inst = me ? findInstance(me, instanceId) : null; if (!me || !inst) return;
  const base = shopItem(inst.baseId); if (!base) return;
  const before = effectiveStats(me).maxHp;
  me.equipped[base.slot] = inst.id;
  const after = effectiveStats(me).maxHp;
  me.hp = Math.max(1, Math.min(after, me.hp + (after - before)));
  await persistFighter(me); renderAll();
}
async function sellItem(instanceId) {
  if (busy) return;
  const me = active(); const inst = me ? findInstance(me, instanceId) : null; if (!me || !inst) return;
  normalizeFighter(me);
  const base = shopItem(inst.baseId); if (!base) return;
  const value = instanceSellValue(inst);
  if (!await confirmAsync('Sell ' + instanceLabel(inst) + ' for ' + value + ' gold?' + (inst.enchant ? ' Its +' + inst.enchant + ' enchantment will be lost.' : ''), 'Sell')) return;
  if (me.equipped && me.equipped[base.slot] === inst.id) delete me.equipped[base.slot];
  me.inventory = (me.inventory || []).filter(x => x.id !== inst.id);
  me.gold += value;
  me.hp = Math.min(me.hp, effectiveStats(me).maxHp);
  toast('Sold ' + instanceLabel(inst) + ' for ' + value + ' gold.');
  await persistFighter(me); renderAll();
}
async function pvpDuel(defenderId) {
  const me = active(); if (!me) return;
  const defender = allFighters().find(f => f.id === defenderId);
  if (!defender) return;
  if (defender.atInn) { toast(defender.name + ' is resting at the Red Dragon Inn and cannot be dueled.'); return; }
  if (me.hp <= 0 || defender.hp <= 0) { toast('A fighter with 0 HP cannot duel — heal at the Inn first.'); return; }
  const blocked = pvpBlockReason(me, defender);
  if (blocked) { toast(blocked); return; }
  if (!spendTurns(me, 2)) { renderAll(); return; }
  await runPvp(me, defender, 'duel');
}
async function runPvp(me, defender, source) {
  const r = simulateFight(me, defender, true);
  const log = r.log.slice();
  const winner = r.won ? me : defender;
  const loser = r.won ? defender : me;
  // Apply BOTH fighters' outcomes locally first (remote mode re-syncs from server).
  me.hp = r.attackerHpLeft; defender.hp = r.defenderHpLeft;
  winner.pvpWins++; loser.pvpLosses++;
  winner.fame += 6; winner.gold += 25; loser.gold = Math.max(0, loser.gold - 10);
  const wNew = elo(winner.rating, loser.rating, true);
  const lNew = elo(loser.rating, winner.rating, false);
  winner.rating = wNew; loser.rating = lNew;
  log.push('🏆 ' + winner.name + ' wins the duel! +6 fame, +25 gold. Ratings: ' + winner.name + ' → ' + winner.rating + ', ' + loser.name + ' → ' + loser.rating + '.');
  await recordPvpResult(winner, loser, log);
  if (!remoteMode) {
    const dLocal = localFighter(defender.id); if (dLocal && dLocal !== defender) Object.assign(dLocal, defender);
    const mLocal = localFighter(me.id); if (mLocal && mLocal !== me) Object.assign(mLocal, me);
    saveLocal();
  }
  if (remoteMode && scoutedCache.fighterId === me.id) scoutedCache.names.add(defender.name);
  state.history.unshift({ type: 'pvp', opponent: defender.name, text: 'PvP: ' + me.name + ' vs ' + defender.name + ' — ' + winner.name + ' won', when: new Date().toLocaleString() });
  if (!remoteMode) saveLocal();
  renderAll();
  let anchor = null;
  if (source === 'random') anchor = document.querySelector('.pvp-hero');
  else { const duelBtn = document.querySelector('[data-duel="' + defender.id + '"]'); anchor = duelBtn ? duelBtn.closest('.fighter') : document.querySelector('.pvp-hero'); }
  showInlineLog(anchor, log.join('\n'));
}

/* ---------------- Random PvP bots (v2.0.3) ----------------
   Generated opponents with random stats and random gear, matched near
   the challenger's level. Remote mode: the server generates AND rolls
   the bot (POST /pvp/bot-fight) — nothing about the bout is chosen or
   reported by the client. Local mode: the same generator runs here and
   the client sim rolls it, mirroring local arena fights. Rewards match
   a human duel (+6 fame / +25 gold; -10 gold on a loss) except rating,
   which moves at half the normal Elo delta. No odds preview for bots:
   the fight is instant. Bots are never saved as fighters. */
const BOT_NAMES = ['Kaelith', 'Brannock', 'Sylvaris', 'Durnan', 'Vexanna', 'Thorgil', 'Miressa', 'Fenwick', 'Isolde', 'Rurik', 'Tamsin', 'Gorath', 'Elowen', 'Perrin', 'Sable', 'Haldor', 'Nyssa', 'Corvin', 'Alba', 'Wystan'];
function pickRand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
function varyStat(v) { return Math.max(1, Math.round(v * (0.85 + Math.random() * 0.3))); }
function rollBotItem(slot, level) {
  const inSlot = SHOP.filter(i => i.slot === slot && !i.eventOnly);
  if (level >= 12 && Math.random() < 0.10) {
    const legs = inSlot.filter(i => i.legendary);
    if (legs.length) return pickRand(legs);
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
function rollBotSkills(botLike) {
  const pool = SKILLS.filter(sk => skillUnlocked(botLike, sk));
  const out = [];
  const n = Math.min(pool.length, randInt(0, 3));
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t; }
  for (let i = 0; i < n; i++) out.push(shuffled[i].id);
  return out;
}
// Same generator shape as the server's srvGenerateBot.
function generateBot(challenger) {
  const level = Math.max(3, challenger.level + randInt(-3, 3));
  const cls = pickRand(CLASSES);
  const b = cls.bonus || {};
  let attack = 5 + (b.attack || 0), strength = 5 + (b.strength || 0), defense = 5 + (b.defense || 0);
  let maxHp = 20 + (b.hp || 0) + 4 * (level - 1);
  let poolPts = 3 * (level - 1);
  while (poolPts-- > 0) { const k = randInt(0, 2); if (k === 0) attack++; else if (k === 1) strength++; else defense++; }
  attack = varyStat(attack); strength = varyStat(strength); defense = varyStat(defense); maxHp = varyStat(maxHp);
  const equipped = {}, inventory = [];
  const maxEnch = level < 8 ? 0 : Math.min(5, Math.floor((level - 6) / 3));
  ['weapon', 'armor', 'amulet', 'boots'].forEach(slot => {
    const item = rollBotItem(slot, level);
    const inst = { id: itemUid(), baseId: item.id, rarity: 'common', bonus: blankBonus(), enchant: 0 };
    if (maxEnch > 0 && Math.random() < 0.4) inst.enchant = randInt(1, maxEnch);
    equipped[slot] = inst.id; inventory.push(inst);
  });
  const bot = {
    id: 'bot', name: '🤖 ' + pickRand(BOT_NAMES) + ' (Bot)',
    charClass: cls.id, faction: pickRand(FACTIONS).id, description: '',
    level, xp: 0, gold: 0, fame: 0,
    rating: Math.max(100, challenger.rating + randInt(-120, 120)),
    hp: maxHp, maxHp, attack, strength, defense,
    turns: MAX_TURNS, lastTurnAt: Date.now(), inventory, equipped,
    clanName: null, clanTag: null, atInn: false,
    skills: [], tactics: [], materials: { scrap: 0, essence: 0, scale: 0 },
    wins: 0, losses: 0, pvpWins: 0, pvpLosses: 0,
    turnCapBonus: 0, enchants: {}, potions: { draught: 0, tonic: 0, charm: 0 },
    buffs: { xpFights: 0, goldDoubleNext: false, suiteFights: 0 }, prestige: 0, gildedUntil: 0, fatigue: {}, owner: null,
    createdAt: new Date().toISOString()
  };
  bot.skills = rollBotSkills(bot);
  bot.tactics = bot.skills.slice();
  // The sim reads a player-defender's CURRENT hp; bots enter at their
  // geared max HP, like the old stat-block conversion did.
  bot.hp = effectiveStats(bot).maxHp;
  return bot;
}
function botView(bot) {
  const eff = effectiveStats(bot);
  return {
    name: bot.name, charClass: bot.charClass, faction: bot.faction, level: bot.level, rating: bot.rating,
    hp: eff.maxHp, attack: eff.attack, strength: eff.strength, defense: eff.defense,
    gear: Object.entries(bot.equipped || {}).map(([slot, instanceId]) => { const inst = findInstance(bot, instanceId); const item = inst ? shopItem(inst.baseId) : null; return item ? { slot, name: item.name, rarity: inst.rarity || 'common' } : null; }).filter(Boolean),
    skills: (bot.tactics || []).map(id => { const sk = skillById(id); return sk ? sk.name : null; }).filter(Boolean)
  };
}
function botCardHtml(bot) {
  const gear = (bot.gear || []).map(g => esc(g.name)).join(' · ');
  const skills = (bot.skills || []).join(' · ');
  return '<div class="fighter"><div><strong>' + esc(bot.name) + '</strong> <span class="muted small">Lvl ' + bot.level + ' ' + esc(classById(bot.charClass).name) + ' · ' + esc(factionById(bot.faction).name) + ' · 🎖️ ' + bot.rating + ' rating</span>' + (gear ? '<br><span class="muted small">🛡️ Gear: ' + gear + '</span>' : '') + (skills ? '<br><span class="muted small">⚡ Skills: ' + esc(skills) + '</span>' : '') + '</div></div>';
}
function showBotRecap(bot, log) {
  document.querySelectorAll('.bot-card').forEach(el => el.remove());
  const hero = document.querySelector('.pvp-hero');
  if (!hero) return;
  const div = document.createElement('div');
  div.className = 'bot-card';
  div.innerHTML = botCardHtml(bot);
  hero.after(div);
  showInlineLog(div, log.join('\n'));
}
async function pvpBotFight() {
  if (busy) return;
  const me = active(); if (!me) return;
  if (me.atInn) { toast('You are resting at the Inn — check out before dueling.'); return; }
  if (me.hp <= 0) { toast('You are knocked out — rest at the Inn first.'); return; }
  if (me.level < 3) { toast('You are under new-fighter protection (below level 3) and cannot duel yet.'); return; }
  if (remoteMode) { await botFightRemote(me); return; }
  await botFightLocal(me);
}
/* Remote bot duel: the server generated and rolled everything — the
   client mirrors the bout into local history and renders the recap. */
async function botFightRemote(me) {
  setBusy(true);
  let data;
  try {
    data = await api('/pvp/bot-fight', { method: 'POST', body: JSON.stringify({ fighterId: me.id }) });
  } catch (e) {
    toast(e.message);
    return;
  } finally { setBusy(false); }
  if (!data || !data.fighter || !data.bot || !Array.isArray(data.log)) { toast('The bot match returned an unexpected result — try again.'); return; }
  state.history.unshift({ type: 'pvp', opponent: data.bot.name, text: 'PvP: ' + me.name + ' vs ' + data.bot.name + ' — ' + (data.won ? me.name : data.bot.name) + ' won', when: new Date().toLocaleString() });
  state.history = state.history.slice(0, 50);
  await refreshRemote();
  showBotRecap(data.bot, data.log);
}
async function botFightLocal(me) {
  if (!spendTurns(me, 2)) { renderAll(); return; }
  const bot = generateBot(me);
  const r = simulateFight(me, bot, true);
  const log = r.log.slice();
  me.hp = r.attackerHpLeft;
  const oldRating = me.rating;
  me.rating = oldRating + Math.round((elo(me.rating, bot.rating, r.won) - me.rating) / 2);
  if (r.won) {
    me.pvpWins++; me.fame += 6; me.gold += 25;
    log.push('🏆 ' + me.name + ' wins the duel! +6 fame, +25 gold. Rating: ' + oldRating + ' → ' + me.rating + ' (half rating vs bots).');
  } else {
    me.pvpLosses++; me.gold = Math.max(0, me.gold - 10);
    log.push('🏆 ' + bot.name + ' wins the duel! You lose 10 gold. Rating: ' + oldRating + ' → ' + me.rating + ' (half rating vs bots).');
  }
  state.history.unshift({ type: 'pvp', opponent: bot.name, text: 'PvP: ' + me.name + ' vs ' + bot.name + ' — ' + (r.won ? me.name : bot.name) + ' won', when: new Date().toLocaleString() });
  state.history = state.history.slice(0, 50);
  saveLocal();
  renderAll();
  showBotRecap(botView(bot), log);
}

/* ---------------- Wire up ---------------- */
function fillSelects() {
  const cls = CLASSES.map(c => '<option value="' + c.id + '">' + c.name + '</option>').join('');
  const fac = FACTIONS.map(f => '<option value="' + f.id + '">' + f.name + '</option>').join('');
  $('classSelect').innerHTML = cls; $('factionSelect').innerHTML = fac;
  $('rivalClassSelect').innerHTML = cls; $('rivalFactionSelect').innerHTML = fac;
  // Creation detail boxes: flavour line first, then the mechanical truth.
  const updateClass = () => {
    const c = classById($('classSelect').value);
    $('classBlurb').textContent = c.flavor + ' — ' + c.blurb;
  };
  const updateFaction = () => {
    const f = factionById($('factionSelect').value);
    const el = $('factionBlurb');
    if (el) el.textContent = f.flavor + ' Factions are identity and flavour only — no stat bonus and no combat effect, so pick the banner you like.';
  };
  $('classSelect').addEventListener('change', updateClass); updateClass();
  $('factionSelect').addEventListener('change', updateFaction); updateFaction();
}
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('active')); b.classList.add('active');
  document.querySelectorAll('.tabpane').forEach(p => p.classList.toggle('hidden', p.getAttribute('data-pane') !== b.getAttribute('data-tab')));
}));
document.querySelectorAll('[data-stat]').forEach(b => b.addEventListener('click', async () => {
  if (busy) return;
  const me = active(); if (!me) return;
  if (!spendTurns(me, 1)) { renderAll(); return; }
  const stat = b.getAttribute('data-stat'); me[stat] += 1;
  const xpGain = Math.round(15 * prestigeMult(me));
  const log = ['You train ' + stat.toUpperCase() + ' → ' + me[stat] + '. (+' + xpGain + ' XP)'];
  const lvlBefore = me.level;
  gainXp(me, xpGain, log);
  if (me.level > lvlBefore) toast('⭐ Level up! ' + me.name + ' is now level ' + me.level + ' — fully healed.');
  $('trainLog').textContent = log.join('\n');
  await persistFighter(me); renderAll(); $('trainLog').textContent = log.join('\n');
  try { $('trainLog').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}));
document.querySelectorAll('[data-train5]').forEach(b => b.addEventListener('click', async () => {
  if (busy) return;
  const me = active(); if (!me) return;
  if (!spendTurns(me, 5)) { renderAll(); return; }
  const stat = b.getAttribute('data-train5'); me[stat] += 5;
  const xpGain = Math.round(75 * prestigeMult(me));
  const log = ['You train ' + stat.toUpperCase() + ' ×5 → ' + me[stat] + '. (+' + xpGain + ' XP)'];
  const lvlBefore = me.level;
  gainXp(me, xpGain, log);
  if (me.level > lvlBefore) toast('⭐ Level up! ' + me.name + ' is now level ' + me.level + ' — fully healed.');
  $('trainLog').textContent = log.join('\n');
  await persistFighter(me); renderAll(); $('trainLog').textContent = log.join('\n');
  try { $('trainLog').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}));
$('createForm').addEventListener('submit', async e => {
  e.preventDefault(); const fd = new FormData(e.target);
  const name = String(fd.get('name') || '').trim();
  if (name && allFighters().some(f => f.name.toLowerCase() === name.toLowerCase())) {
    if (!await confirmAsync('A fighter named “' + name + '” already exists on this board. Create another with the same name?', 'Create')) return;
  }
  const f = await createFighterFlow(fd.get('name'), fd.get('charClass'), fd.get('faction'), fd.get('description'), true);
  if (!f) return;
  toast('Welcome to the arena, ' + f.name + '! You start safe at the Red Dragon Inn — check out when you are ready to fight.');
  e.target.reset(); fillSelects(); renderAll();
});
$('addRivalForm').addEventListener('submit', async e => {
  e.preventDefault(); const fd = new FormData(e.target);
  const f = await createFighterFlow(fd.get('name'), fd.get('charClass'), fd.get('faction'), '', false);
  if (!f) return;
  toast('Added fighter profile: ' + f.name); e.target.reset(); fillSelects(); renderAll();
});
$('clanForm').addEventListener('submit', async e => {
  e.preventDefault(); const me = active(); if (!me) return;
  if (me.gold < 200) { toast('Founding a clan costs 200 gold — you have ' + me.gold + '.'); return; }
  const fd = new FormData(e.target);
  const tag = String(fd.get('clanTag')).toUpperCase();
  if (!await confirmAsync('Found clan “' + fd.get('clanName') + '” [' + tag + '] for 200 gold? The name and tag are permanent.', 'Found Clan')) return;
  me.gold -= 200; me.clanName = fd.get('clanName'); me.clanTag = tag;
  toast('Clan founded: [' + me.clanTag + '] ' + me.clanName);
  await persistFighter(me); renderAll();
});
$('btnInnRest').addEventListener('click', async () => {
  const me = active(); if (!me) return;
  if (me.gold < 10) { toast('Resting at the Inn costs 10 gold — you only have ' + me.gold + '. Win a bout in the Arena to earn more.'); return; }
  const extending = me.atInn;
  me.gold -= 10;
  me.atInn = true; me.hp = effectiveStats(me).maxHp; me.turns = maxTurnsFor(me); me.lastTurnAt = Date.now();
  toast(extending ? 'You extend your stay (-10 gold): healed, turns refilled, still protected.' : 'You rest at the Red Dragon Inn (-10 gold): fully healed, turns restored, safe from duels.');
  await persistFighter(me); renderAll();
});
$('btnInnLeave').addEventListener('click', async () => {
  const me = active(); if (!me) return; me.atInn = false;
  toast('You check out of the Inn and return to the arena.');
  await persistFighter(me); renderAll();
});
$('btnSuite').addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me);
  if (me.gold < 100) { toast('The Luxury Suite costs 100 gold.'); return; }
  me.gold -= 100;
  me.atInn = true; me.hp = effectiveStats(me).maxHp; me.turns = maxTurnsFor(me); me.lastTurnAt = Date.now();
  me.buffs.suiteFights = 3;
  toast('🛋️ Luxury Suite: healed, turns restored, protected — and +25% gold & XP on your next 3 arena wins.');
  await persistFighter(me); renderAll();
});
document.querySelectorAll('[data-bet]').forEach(b => b.addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me);
  const bet = Number(b.getAttribute('data-bet'));
  if (me.gold < bet) { toast('Not enough gold for a ' + bet + 'g bet.'); return; }
  me.gold -= bet;
  const you = 1 + Math.floor(Math.random() * 6);
  const house = 1 + Math.floor(Math.random() * 6);
  if (you > house) { me.gold += bet * 2; $('diceLog').textContent = '🎲 You rolled ' + you + ' vs the house’s ' + house + ' — you win ' + bet + 'g!'; }
  else { $('diceLog').textContent = '🎲 You rolled ' + you + ' vs the house’s ' + house + ' — the house takes your ' + bet + 'g.' + (you === house ? ' (Ties go to the house.)' : ''); }
  await persistFighter(me); renderAll();
}));
$('btnTurnCap').addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me);
  if ((me.turnCapBonus || 0) >= 8) { toast('Max turns already maxed at ' + maxTurnsFor(me) + '.'); return; }
  const cost = turnCapCost(me);
  if (me.gold < cost) { toast('Not enough gold — +1 max turn costs ' + cost + 'g.'); return; }
  if (!await confirmAsync('Buy +1 max turn (permanent) for ' + cost + ' gold? Your turn cap becomes ' + (maxTurnsFor(me) + 1) + '.', 'Buy')) return;
  me.gold -= cost; me.turnCapBonus = (me.turnCapBonus || 0) + 1;
  toast('Max turns up! You can now hold ' + maxTurnsFor(me) + ' turns.');
  await persistFighter(me); renderAll();
});
$('btnRefillOne').addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me); regenTurns(me);
  if (me.turns >= maxTurnsFor(me)) { toast('Already at full turns.'); return; }
  if (me.gold < 40) { toast('A turn refill costs 40 gold.'); return; }
  me.gold -= 40; me.turns += 1; me.lastTurnAt = Date.now();
  toast('Bought 1 turn (40g). Turns: ' + me.turns + '/' + maxTurnsFor(me) + '.');
  await persistFighter(me); renderAll();
});
$('btnRefillAll').addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me); regenTurns(me);
  const missing = maxTurnsFor(me) - me.turns;
  if (missing <= 0) { toast('Already at full turns.'); return; }
  const afford = Math.min(missing, Math.floor(me.gold / 40));
  if (afford <= 0) { toast('A turn refill costs 40 gold.'); return; }
  me.gold -= afford * 40; me.turns += afford; me.lastTurnAt = Date.now();
  toast('Refilled ' + afford + ' turn' + (afford === 1 ? '' : 's') + ' (' + (afford * 40) + 'g).');
  await persistFighter(me); renderAll();
});
document.querySelectorAll('[data-buy-consumable]').forEach(b => b.addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me);
  const k = b.getAttribute('data-buy-consumable'); const c = CONSUMABLES[k]; if (!c) return;
  if (me.gold < c.price) { toast('Not enough gold.'); return; }
  me.gold -= c.price; me.potions[k] = (me.potions[k] || 0) + 1;
  toast('Bought ' + c.name + ' (you hold ' + me.potions[k] + ').');
  await persistFighter(me); renderAll();
}));
document.querySelectorAll('[data-use-consumable]').forEach(b => b.addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me);
  const k = b.getAttribute('data-use-consumable');
  if (!me.potions[k]) { toast('None left — buy one first.'); return; }
  if (k === 'draught') {
    const s = effectiveStats(me);
    if (me.hp >= s.maxHp) { toast('Already at full health.'); return; }
    me.hp = s.maxHp; me.potions[k]--;
    toast('You quaff the Healing Draught: fully healed (' + me.hp + ' HP).');
  } else if (k === 'tonic') {
    if (me.buffs.xpFights >= 3) { toast('XP Tonic is already at full strength (3 wins).'); return; }
    me.buffs.xpFights = 3; me.potions[k]--;
    toast('XP Tonic active: +50% XP on your next 3 arena wins.');
  } else if (k === 'charm') {
    if (me.buffs.goldDoubleNext) { toast('Golden Charm is already active.'); return; }
    me.buffs.goldDoubleNext = true; me.potions[k]--;
    toast('Golden Charm active: double gold on your next arena win.');
  }
  await persistFighter(me); renderAll();
}));
$('btnPrestige').addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me);
  if (me.level < 10) { toast('Reach level 10 to prestige.'); return; }
  if (!await confirmAsync('Prestige ' + me.name + '?\n\nRESETS: level → 1, XP → 0, Attack / Strength / Defense / HP → class base values.\nKEEPS: gold, gear & enchantments, clan, fame, rating, PvP record, turn upgrades, consumables.\nREWARD: a permanent +10% gold & XP bonus that stacks with every prestige.', 'Prestige')) return;
  const cls = classById(me.charClass); const b = cls.bonus || {};
  me.prestige = (me.prestige || 0) + 1;
  me.level = 1; me.xp = 0;
  me.attack = 5 + (b.attack || 0); me.strength = 5 + (b.strength || 0); me.defense = 5 + (b.defense || 0);
  me.maxHp = 20 + (b.hp || 0); me.hp = me.maxHp;
  toast('👑 Prestige ' + me.prestige + '! Back to level 1 — every arena win and training session now pays +' + Math.round(me.prestige * 10) + '% gold & XP, forever.');
  await persistFighter(me); renderAll();
});
$('btnGild').addEventListener('click', async () => {
  const me = active(); if (!me) return; normalizeFighter(me);
  if (isGilded(me)) { toast('Your name is already gilded.'); return; }
  if (me.gold < 500) { toast('Gilding your name costs 500 gold.'); return; }
  me.gold -= 500; me.gildedUntil = Date.now() + 7 * 24 * 60 * 60 * 1000;
  toast('✨ Your name shines gold for 7 days!');
  await persistFighter(me); renderAll();
});
$('btnRandomPvp').addEventListener('click', async () => {
  const me = active(); if (!me) return;
  if (me.atInn) { toast('You are resting at the Inn — check out before dueling.'); return; }
  if (me.hp <= 0) { toast('You are knocked out — rest at the Inn first.'); return; }
  let opp = null;
  try { opp = await getRandomOpponent(me); } catch (e) { toast('Matchmaking failed: ' + e.message); return; }
  if (!opp) { toast(remoteMode ? 'No eligible random opponent on the server yet (everyone else is new, resting, or it’s just you).' : 'No eligible local rival yet — add a profile in PvP or import a friend’s save first.'); return; }
  if (opp.hp <= 0) { toast(opp.name + ' was matched but is knocked out — try again for another opponent.'); return; }
  const blocked = pvpBlockReason(me, opp);
  if (blocked) { toast(blocked + ' Try again for another opponent.'); return; }
  if (!spendTurns(me, 2)) { renderAll(); return; }
  toast('🎲 Matched against ' + opp.name + ' (Lvl ' + opp.level + ', rating ' + opp.rating + ')!');
  await runPvp(me, opp, 'random');
});
$('btnBotPvp').addEventListener('click', pvpBotFight);
$('btnSwitch').addEventListener('click', () => { state.activeId = null; if (!remoteMode) saveLocal(); renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
/* Collapsing HUD (mobile sticky layout): the character card shrinks to a
   one-line mini bar as you scroll and grows back near the top.
   History: the original toggle changed the sticky card's height
   mid-gesture; the document shrank under the user's finger, so slow
   drags caught and only flicks scrolled (and the repaint ghosted).
   v2.0.3a deferred the toggle until scrolling settled, which fixed the
   scrolling but made the swap feel abrupt.
   v2.0.3b: the card's size is decoupled from the document. #hud is a
   sticky shell whose height JS pins to the FULL card height; the
   visible card (.hud-inner) is absolutely positioned inside it, so
   resizing it never changes the document and can never fight a gesture.
   The shrink is scroll-linked: hudPaint(p) maps scroll progress p in
   [0,1] to the inner card's height/padding plus a contents-to-mini-bar
   crossfade; if a scroll stops mid-collapse, the card snaps gently to
   the nearer end state. Shell is pointer-events:none with the inner
   card pointer-events:auto, so list content scrolling under the
   transparent part of the shell stays tappable. HUD design unchanged. */
let hudMiniOn = false;
let hudP = 0; // 0 = full card, 1 = mini bar
let hudFullH = 0, hudMiniH = 0;
let hudSettleTimer = 0;
let hudSnapAnim = 0;
function hudInner() { return $('hudInner'); }
function hudSections() { const i = hudInner(); return i ? Array.from(i.children).filter(el => el.id !== 'hudMini') : []; }
function hudIsSticky(hud) { try { return window.getComputedStyle(hud).position === 'sticky'; } catch (e) { return false; } }
function hudPFromScroll() {
  const y = window.scrollY || 0;
  return Math.min(1, Math.max(0, (y - 120) / 180));
}
function hudMeasure() {
  const hud = $('hud'), inner = hudInner(), bar = $('hudMini');
  if (!hud || !inner || !bar) return;
  if (!hudIsSticky(hud) || hud.classList.contains('hidden')) { hud.style.height = ''; return; }
  const secs = hudSections();
  // Natural full height: clear every override, then read.
  hud.classList.remove('hud-mini');
  inner.style.height = ''; inner.style.paddingTop = ''; inner.style.paddingBottom = '';
  bar.style.display = ''; bar.style.opacity = '';
  secs.forEach(el => { el.style.opacity = ''; el.style.display = ''; });
  hudFullH = inner.offsetHeight;
  // Mini height: replicate the end state (bar only, mini padding), read, restore.
  secs.forEach(el => { el.style.display = 'none'; });
  bar.style.display = 'flex';
  inner.style.paddingTop = '8px'; inner.style.paddingBottom = '8px';
  hudMiniH = inner.offsetHeight;
  secs.forEach(el => { el.style.display = ''; });
  bar.style.display = ''; inner.style.paddingTop = ''; inner.style.paddingBottom = '';
  hud.style.height = hudFullH + 'px';
  hudPaint(hudPFromScroll());
}
function hudPaint(p) {
  const hud = $('hud'), inner = hudInner(), bar = $('hudMini');
  if (!hud || !inner || !bar) return;
  hudP = p;
  hudMiniOn = p >= 1;
  if (!hudFullH) return;
  if (p <= 0) {
    hud.classList.remove('hud-mini');
    inner.style.height = ''; inner.style.paddingTop = ''; inner.style.paddingBottom = '';
    bar.style.display = ''; bar.style.opacity = '';
    hudSections().forEach(el => { el.style.opacity = ''; });
    return;
  }
  if (p >= 1) {
    hud.classList.add('hud-mini');
    bar.style.display = ''; bar.style.opacity = '';
    hudSections().forEach(el => { el.style.opacity = ''; });
    inner.style.height = hudMiniH + 'px';
    inner.style.paddingTop = ''; inner.style.paddingBottom = ''; // the .hud-mini .hud-inner rule supplies the 8px padding
    return;
  }
  hud.classList.remove('hud-mini');
  inner.style.height = Math.round(hudFullH + (hudMiniH - hudFullH) * p) + 'px';
  const pad = (12 - 4 * p).toFixed(1) + 'px';
  inner.style.paddingTop = pad; inner.style.paddingBottom = pad;
  bar.style.display = 'flex';
  bar.style.opacity = String(Math.min(1, Math.max(0, (p - 0.5) / 0.5)));
  const secOp = String(Math.min(1, Math.max(0, 1 - p / 0.7)));
  hudSections().forEach(el => { el.style.opacity = secOp; });
}
function hudScrollPaint() {
  const hud = $('hud'); if (!hud) return;
  cancelAnimationFrame(hudSnapAnim);
  if (!hudIsSticky(hud) || hud.classList.contains('hidden')) return;
  if (!hudFullH) { hudMeasure(); return; }
  hudPaint(hudPFromScroll());
  clearTimeout(hudSettleTimer);
  hudSettleTimer = setTimeout(settleHudMini, 160);
}
function settleHudMini() {
  if (hudP <= 0 || hudP >= 1) return;
  const target = hudP < 0.5 ? 0 : 1;
  const from = hudP, start = performance.now(), dur = 170;
  cancelAnimationFrame(hudSnapAnim);
  const step = (t) => {
    const k = Math.min(1, (t - start) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    hudPaint(from + (target - from) * e);
    if (k < 1) hudSnapAnim = requestAnimationFrame(step);
  };
  hudSnapAnim = requestAnimationFrame(step);
}
function hudRefresh() { hudMeasure(); }
window.addEventListener('scroll', hudScrollPaint, { passive: true });
window.addEventListener('scrollend', settleHudMini, { passive: true });
window.addEventListener('resize', hudMeasure);
$('hudMini').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
/* Floating page menu (mobile): a 🧭 button replaces the tab bar on small
   screens; its sheet mirrors the tabs and drives the same buttons. */
function buildFabMenu() {
  const list = $('fabMenuList'); if (!list) return;
  list.innerHTML = '';
  document.querySelectorAll('#tabs button').forEach(b => {
    const item = document.createElement('button');
    item.className = 'fab-menu-item' + (b.classList.contains('active') ? ' active' : '');
    item.textContent = b.textContent;
    item.setAttribute('data-fab-tab', b.getAttribute('data-tab'));
    item.addEventListener('click', () => { b.click(); buildFabMenu(); closeFabMenu(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    list.appendChild(item);
  });
  const act = document.querySelector('#tabs button.active');
  $('fabNavLabel').textContent = act ? act.textContent : 'Pages';
}
function openFabMenu() { buildFabMenu(); $('fabMenu').classList.remove('hidden'); }
function closeFabMenu() { $('fabMenu').classList.add('hidden'); }
$('fabNav').addEventListener('click', openFabMenu);
$('fabMenuClose').addEventListener('click', closeFabMenu);
$('fabMenu').addEventListener('click', e => { if (e.target === $('fabMenu')) closeFabMenu(); });
$('btnRegister').addEventListener('click', () => doAuth(true));
$('btnLogin').addEventListener('click', () => doAuth(false));
$('btnLogout').addEventListener('click', () => { setSession(null); toast('Logged out.'); renderAccount(); renderAll(); });
/* In-page confirm/prompt modal. Native window.confirm()/prompt() are
   auto-dismissed by automated browsers (which silently cancels the action),
   so EVERY confirmation in the game goes through this modal
   with regular buttons instead. */
let confirmResolver = null;
let confirmIsInput = false;
function showGameModal(message, opts = {}) {
  return new Promise(resolve => {
    confirmResolver = resolve;
    confirmIsInput = Boolean(opts.input);
    $('confirmText').textContent = message;
    const inp = $('confirmInput');
    inp.classList.toggle('hidden', !confirmIsInput);
    inp.value = '';
    inp.type = opts.password ? 'password' : 'text';
    inp.placeholder = opts.placeholder || '';
    $('btnConfirmYes').textContent = opts.yesLabel || (confirmIsInput ? 'OK' : 'Confirm');
    $('btnConfirmNo').classList.toggle('hidden', Boolean(opts.hideCancel));
    $('confirmModal').classList.remove('hidden');
    if (confirmIsInput) setTimeout(() => { try { inp.focus(); } catch (e) {} }, 30);
  });
}
function settleGameModal(value) {
  $('confirmModal').classList.add('hidden');
  if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(value); }
}
function confirmAsync(message, yesLabel) { return showGameModal(message, { yesLabel }).then(v => v === true); }
function noticeAsync(message) { return showGameModal(message, { yesLabel: 'OK', hideCancel: true }).then(() => {}); }
function promptAsync(message, opts = {}) { return showGameModal(message, Object.assign({ input: true }, opts)); }
$('btnConfirmYes').addEventListener('click', () => settleGameModal(confirmIsInput ? $('confirmInput').value : true));
$('btnConfirmNo').addEventListener('click', () => settleGameModal(confirmIsInput ? null : false));
$('confirmModal').addEventListener('click', e => { if (e.target === $('confirmModal')) settleGameModal(confirmIsInput ? null : false); });
$('confirmInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('btnConfirmYes').click(); } if (e.key === 'Escape') $('btnConfirmNo').click(); });
$('btnCloseProfile').addEventListener('click', () => $('profileModal').classList.add('hidden'));
$('profileModal').addEventListener('click', e => { if (e.target === $('profileModal')) $('profileModal').classList.add('hidden'); });
$('btnRefreshRemote').addEventListener('click', refreshRemote);
/* Boot */
/* Father Time countdown (v2.5.1): once a second, refresh the event
   card's countdown text in place — a text-only update, no re-render —
   and when the event state flips (the start moment, or the end that
   removes the card and the New Year theme) re-render exactly once. */
let lastEventState = null;
function startEventTicker() {
  const opp = eventOpponent(); if (!opp) return;
  lastEventState = eventState(opp, Date.now());
  setInterval(() => {
    const st = eventState(opp, Date.now());
    if (st !== lastEventState) { lastEventState = st; renderAll(); return; }
    const el = document.querySelector('[data-event-countdown]');
    if (el) el.textContent = eventCountdownText(opp, Date.now());
  }, 1000);
}
(async function boot() { const vt = $('versionTag'); if (vt) vt.textContent = 'v' + GAME_VERSION; fillSelects(); await initRemote(); await autoLinkFighters(); renderAll(); startEventTicker(); })();
