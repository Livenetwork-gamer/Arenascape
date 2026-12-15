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
const CLASSES = [
  { id: 'knight', name: 'Knight', blurb: 'Attack + Defense + Strength. Balanced and tough. +2 Defense, +1 Attack.', bonus: { defense: 2, attack: 1 } },
  { id: 'duelist', name: 'Duelist', blurb: 'A pure Attack specialist. Strikes first and often. +3 Attack.', bonus: { attack: 3 } },
  { id: 'ranger', name: 'Ranger (Arcane Archer path)', blurb: 'Fast and evasive. +2 Attack, +1 Defense, +5 max HP path bonus in duels.', bonus: { attack: 2, defense: 1 } },
  { id: 'battlemage', name: 'Battle Mage', blurb: 'Magic woven into melee. +2 Strength, +1 Attack — hits unusually hard.', bonus: { strength: 2, attack: 1 } }
];
const FACTIONS = [
  { id: 'ember', name: 'Ember Court' },
  { id: 'azure', name: 'Azure Covenant' },
  { id: 'verdant', name: 'Verdant Pact' },
  { id: 'obsidian', name: 'Obsidian Order' }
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
  { name: 'Ragnok, the Pit God', level: 28, hp: 2500, attack: 281, strength: 269, defense: 156, gold: 3750, xp: 4688, fame: 1019, turns: 5 }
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
  { id: 'godslayer', name: 'Godslayer', slot: 'weapon', price: 5000, bonus: { attack: 28, strength: 16 }, legendary: true }
];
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

function makeFighter(name, charClass, faction, description) {
  const cls = classById(charClass);
  const b = cls.bonus || {};
  return {
    id: uid(), name: String(name).slice(0, 24), charClass, faction,
    description: description || '',
    level: 1, xp: 0, gold: 50, fame: 0, rating: 1000,
    hp: 20 + (b.hp || 0), maxHp: 20 + (b.hp || 0),
    attack: 5 + (b.attack || 0), strength: 5 + (b.strength || 0), defense: 5 + (b.defense || 0),
    turns: MAX_TURNS, lastTurnAt: Date.now(),
    inventory: [], equipped: {},
    clanName: null, clanTag: null, atInn: false,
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
  return f;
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

function effectiveStats(f) {
  const s = { attack: f.attack, strength: f.strength, defense: f.defense, maxHp: f.maxHp };
  Object.values(f.equipped || {}).forEach(itemId => {
    const item = SHOP.find(i => i.id === itemId);
    if (!item) return;
    if (item.bonus.attack) s.attack += item.bonus.attack;
    if (item.bonus.strength) s.strength += item.bonus.strength;
    if (item.bonus.defense) s.defense += item.bonus.defense;
    if (item.bonus.hp) s.maxHp += item.bonus.hp;
    const ench = (f.enchants && f.enchants[itemId]) || 0;
    if (ench > 0) {
      const pk = primaryBonusKey(item);
      if (pk === 'attack') s.attack += ench;
      else if (pk === 'strength') s.strength += ench;
      else if (pk === 'defense') s.defense += ench;
      else if (pk === 'hp') s.maxHp += ench;
    }
  });
  return s;
}
function regenTurns(f) {
  if (!f) return;
  const cap = maxTurnsFor(f);
  if (f.turns >= cap) { f.lastTurnAt = Date.now(); return; }
  const elapsed = Date.now() - (f.lastTurnAt || Date.now());
  const gained = Math.floor(elapsed / TURN_REGEN_MS);
  if (gained > 0) { f.turns = Math.min(cap, f.turns + gained); f.lastTurnAt = Date.now(); }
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
    f.xp -= need; f.level += 1; f.maxHp += 4; f.hp = f.maxHp; need = f.level * 100;
    if (log) log.push('⭐ LEVEL UP! ' + f.name + ' is now level ' + f.level + '. Max HP increased, fully healed.');
  }
}
function elo(a, b, aWon) {
  const expected = 1 / (1 + Math.pow(10, (b - a) / 400));
  return Math.round(a + 32 * ((aWon ? 1 : 0) - expected));
}

/* ---------------- Combat engine ---------------- */
function simulateFight(attacker, defender, defenderIsPlayer) {
  const aS = effectiveStats(attacker);
  const dS = defenderIsPlayer ? effectiveStats(defender) : defender;
  const dMaxHp = defenderIsPlayer ? dS.maxHp : defender.hp;
  let aHp = attacker.hp, dHp = defenderIsPlayer ? defender.hp : defender.hp;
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
    const dAtk = defenderIsPlayer ? dS.attack : defender.attack;
    const dStr = defenderIsPlayer ? dS.strength : defender.strength;
    if (Math.random() * 20 + dAtk > Math.random() * 20 + aS.defense) {
      const dmg = Math.max(1, Math.round((dStr * (0.5 + Math.random())) - aS.defense * 0.35));
      aHp -= dmg; log.push('Round ' + round + ': ' + defender.name + ' hits for ' + dmg + '. (' + Math.max(0, aHp) + ' HP left)');
    } else log.push('Round ' + round + ': ' + defender.name + ' misses.');
  }
  const won = dHp <= 0 && aHp > 0;
  return { won, attackerHpLeft: Math.max(0, aHp), defenderHpLeft: Math.max(0, dHp), rounds: round, log };
}

/* ---------------- Persistence: local vs remote ---------------- */
async function api(path, opts) {
  const res = await fetch(CONFIG.API_BASE_URL.replace(/\/$/, '') + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}));
  if (!res.ok) throw new Error('API ' + res.status);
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
async function persistFighter(f) {
  if (remoteMode) {
    try { await api('/fighters/' + encodeURIComponent(f.id), { method: 'PUT', body: JSON.stringify(f) }); }
    catch (e) { toast('Could not save to server: ' + e.message); }
    await refreshRemote();
  } else saveLocal();
}
async function refreshRemote() {
  if (!remoteMode) return;
  try { remoteFightersCache = await api('/fighters'); } catch (e) {}
  renderAll();
}
async function createFighterFlow(name, charClass, faction, description, makeActive) {
  const f = makeFighter(name, charClass, faction, description);
  if (remoteMode) {
    try {
      const created = await api('/fighters', { method: 'POST', body: JSON.stringify(f) });
      if (created && created.id) f.id = created.id;
      await refreshRemote();
    } catch (e) { toast('Server create failed (' + e.message + ') — saved locally instead.'); remoteMode = false; setConn('error', '● Server unreachable — fell back to local save'); }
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
  renderLobby();
  if (me) { allFighters().forEach(normalizeFighter); regenTurns(me); renderHud(me); renderOpponents(); renderShop(me); renderInn(me); renderClan(me); renderUpgrades(me); renderPvp(me); renderHall(); renderHistory(); }
  $('lobby').classList.toggle('hidden', Boolean(me));
  $('game').classList.toggle('hidden', !me);
  $('hud').classList.toggle('hidden', !me);
}
function renderHud(f) {
  const s = effectiveStats(f);
  $('hudName').textContent = f.name;
  $('hudClassFaction').textContent = '— ' + classById(f.charClass).name + ' · ' + factionById(f.faction).name + (f.description ? ' · “' + f.description + '”' : '');
  $('hudLevel').textContent = f.level; $('hudHp').textContent = f.hp + '/' + s.maxHp;
  $('hudGold').textContent = f.gold; $('hudFame').textContent = f.fame;
  $('hudTurns').textContent = f.turns; $('hudRating').textContent = f.rating; $('hudXp').textContent = f.xp + '/' + (f.level * 100);
  $('hudClan').classList.toggle('hidden', !f.clanName);
  if (f.clanName) $('hudClan').textContent = '[' + f.clanTag + '] ' + f.clanName;
  $('hudInn').classList.toggle('hidden', !f.atInn);
  $('hudStats').innerHTML = '<div>⚔️ Attack<br><b>' + s.attack + '</b></div><div>💪 Strength<br><b>' + s.strength + '</b></div><div>🛡️ Defense<br><b>' + s.defense + '</b></div><div>Arena<br><b>' + f.wins + 'W / ' + f.losses + 'L</b></div><div>PvP<br><b>' + f.pvpWins + 'W / ' + f.pvpLosses + 'L</b></div>';
  const pills = [];
  if (f.prestige) pills.push('<span class="pill">👑 Prestige ' + f.prestige + ' (+' + Math.round(f.prestige * 10) + '% gold/XP)</span>');
  if (f.buffs && f.buffs.xpFights > 0) pills.push('<span class="pill">🧪 XP tonic: +50% XP (' + f.buffs.xpFights + ' wins left)</span>');
  if (f.buffs && f.buffs.goldDoubleNext) pills.push('<span class="pill">✨ Golden charm: 2× gold on next win</span>');
  if (f.buffs && f.buffs.suiteFights > 0) pills.push('<span class="pill inn">🛋️ Suite bonus: +25% (' + f.buffs.suiteFights + ' wins left)</span>');
  if (isGilded(f)) pills.push('<span class="pill legendary">✨ Gilded name</span>');
  $('hudBuffs').innerHTML = pills.join('');
}
function fighterCard(f, showPlay) {
  return '<div class="fighter"><div><strong>' + gildedName(f) + '</strong> <span class="muted">Lvl ' + f.level + ' ' + esc(classById(f.charClass).name) + ' · ' + esc(factionById(f.faction).name) + (f.clanName ? ' · [' + esc(f.clanTag) + ']' : '') + (f.atInn ? ' · 🛡️ at Inn' : '') + '</span><br><span class="muted small">🏆 ' + f.fame + ' fame · 🎖️ ' + f.rating + ' rating · 🪙 ' + f.gold + ' gold · PvP ' + f.pvpWins + 'W/' + f.pvpLosses + 'L</span></div>' +
    (showPlay ? '<button class="btn primary" data-play="' + f.id + '">PLAY</button>' : '') + '</div>';
}
function renderLobby() {
  const list = allFighters();
  $('fighterList').innerHTML = list.length ? list.map(f => fighterCard(f, true)).join('') : '<p class="muted">No fighters yet — create your first one below.</p>';
  document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => { state.activeId = b.getAttribute('data-play'); if (!remoteMode) saveLocal(); renderAll(); }));
}
function renderOpponents() {
  $('opponentList').innerHTML = OPPONENTS.map((o, i) => {
    const t = o.turns || 1;
    const tag = t >= 5 ? ' <span class="pill">☠️ RAID BOSS</span>' : t === 3 ? ' <span class="pill">💀 BOSS</span>' : t === 2 ? ' <span class="pill">⚔️ ELITE</span>' : '';
    return '<div class="opp"><strong>' + esc(o.name) + '</strong>' + tag + '<br><span class="muted small">Level ' + o.level + ' · HP ' + o.hp + ' · ATK ' + o.attack + ' / STR ' + o.strength + ' / DEF ' + o.defense + '<br>Reward: ' + o.gold + 'g · ' + o.xp + ' XP · ' + o.fame + ' fame</span><br><br><button class="btn primary" data-arena="' + i + '">Fight (' + t + (t === 1 ? ' turn' : ' turns') + ')</button></div>';
  }).join('');
  document.querySelectorAll('[data-arena]').forEach(b => b.addEventListener('click', () => arenaFight(Number(b.getAttribute('data-arena')))));
}
function renderShop(me) {
  $('shopList').innerHTML = SHOP.map(item => {
    const owned = (me.inventory || []).includes(item.id);
    const bonus = Object.entries(item.bonus).map(([k, v]) => '+' + v + ' ' + k.toUpperCase()).join(', ');
    return '<div class="item' + (item.legendary ? ' legendary' : '') + '"><strong>' + esc(item.name) + '</strong> <span class="muted small">(' + item.slot + ')</span>' + (item.legendary ? ' <span class="pill legendary">🌟 LEGENDARY</span>' : '') + '<br><span class="muted small">' + bonus + ' · ' + item.price + 'g</span><br><br>' +
      (owned ? '<span class="pill">Owned</span>' : '<button class="btn" data-buy="' + item.id + '"' + (me.gold < item.price ? ' disabled' : '') + '>Buy — ' + item.price + 'g</button>') + '</div>';
  }).join('');
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyItem(b.getAttribute('data-buy'))));
  const inv = (me.inventory || []).map(id => SHOP.find(i => i.id === id)).filter(Boolean);
  $('inventoryList').innerHTML = inv.length ? inv.map(item => {
    const eq = me.equipped && me.equipped[item.slot] === item.id;
    return '<div class="fighter"><div><strong>' + (item.legendary ? '🌟 ' : '') + esc(item.name) + '</strong> <span class="muted small">(' + item.slot + ')</span></div><button class="btn' + (eq ? ' equipped' : '') + '" data-equip="' + item.id + '">' + (eq ? 'EQUIPPED' : 'Equip') + '</button></div>';
  }).join('') : '<p class="muted">Nothing yet — buy something above.</p>';
  document.querySelectorAll('[data-equip]').forEach(b => b.addEventListener('click', () => equipItem(b.getAttribute('data-equip'))));
}
function renderInn(me) { $('innStatus').textContent = me.atInn ? 'You are checked in: fully protected from PvP duels.' : 'You are out in the arena: other players can challenge you.'; }
function renderClan(me) {
  $('clanInfo').innerHTML = me.clanName ? '<p>You lead <strong>[' + esc(me.clanTag) + '] ' + esc(me.clanName) + '</strong>.</p>' : '<p class="muted">No clan yet. Found one for 200 gold and your tag shows on the rank board.</p>';
  $('clanForm').classList.toggle('hidden', Boolean(me.clanName));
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
  const inv = (me.inventory || []).map(id => SHOP.find(i => i.id === id)).filter(Boolean);
  $('enchantList').innerHTML = inv.length ? inv.map(item => {
    const lvl = (me.enchants && me.enchants[item.id]) || 0;
    const pk = primaryBonusKey(item);
    const cost = 250 * (lvl + 1);
    return '<div class="fighter"><div><strong>' + (item.legendary ? '🌟 ' : '') + esc(item.name) + (lvl ? ' +' + lvl : '') + '</strong> <span class="muted small">each level adds +1 ' + String(pk).toUpperCase() + (lvl >= 10 ? ' · MAXED' : ' · next level ' + cost + 'g') + '</span></div>' +
      (lvl >= 10 ? '<span class="pill">MAX +10</span>' : '<button class="btn" data-enchant="' + item.id + '"' + (me.gold < cost ? ' disabled' : '') + '>Enchant — ' + cost + 'g</button>') + '</div>';
  }).join('') : '<p class="muted">No gear yet — buy something in the Shop first.</p>';
  document.querySelectorAll('[data-enchant]').forEach(b => b.addEventListener('click', () => enchantItem(b.getAttribute('data-enchant'))));
  $('prestigeInfo').innerHTML = 'Prestige level: <strong>' + (me.prestige || 0) + '</strong> (+' + Math.round((me.prestige || 0) * 10) + '% gold &amp; XP on arena wins and training). ' + (me.level >= 10 ? 'You can prestige now: reset to level 1 with base stats, but keep your gold, gear, enchants, clan and fame — and gain a permanent +10% gold/XP, stacking every prestige.' : 'Reach level 10 to prestige: reset to level 1, keep gold/gear/clan/fame, gain a permanent +10% gold &amp; XP (stacks).');
  $('btnPrestige').disabled = me.level < 10;
  $('gildInfo').textContent = isGilded(me) ? 'Your name is gilded until ' + new Date(me.gildedUntil).toLocaleString() + '.' : 'Gild your name on the rank board, lobby and rival list for 7 days.';
  $('btnGild').disabled = me.gold < 500 || isGilded(me);
}
async function enchantItem(id) {
  const me = active(); const item = SHOP.find(i => i.id === id); if (!me || !item) return;
  normalizeFighter(me);
  const lvl = me.enchants[id] || 0;
  if (lvl >= 10) { toast(item.name + ' is fully enchanted (+10).'); return; }
  const cost = 250 * (lvl + 1);
  if (me.gold < cost) { toast('Not enough gold to enchant.'); return; }
  me.gold -= cost; me.enchants[id] = lvl + 1;
  toast(item.name + ' enchanted to +' + (lvl + 1) + '!');
  await persistFighter(me); renderAll();
}
function rankedBoard() {
  const players = allFighters().map(f => ({ name: f.name, level: f.level, fame: f.fame, rating: f.rating, charClass: classById(f.charClass).name, clanTag: f.clanTag, pvpWins: f.pvpWins, pvpLosses: f.pvpLosses, player: true, gilded: isGilded(f) }));
  return players.sort((a, b) => b.rating - a.rating || b.fame - a.fame);
}
function boardTable(rows, includeLegends) {
  let all = rows.slice();
  if (includeLegends) all = all.concat(LEGENDS.map(l => ({ name: l.name, level: l.level, fame: l.fame, rating: l.rating, charClass: 'Legend', clanTag: null, pvpWins: '-', pvpLosses: '-', player: false }))).sort((a, b) => b.rating - a.rating || b.fame - a.fame);
  if (!all.length) return '<p class="muted">No fighters on the board yet.</p>';
  return '<table><tr><th>#</th><th>Fighter</th><th>Lvl</th><th>Class</th><th>Clan</th><th>Rating</th><th>Fame</th><th>PvP</th></tr>' +
    all.map((r, i) => '<tr><td>' + (i + 1) + (i === 0 ? ' 👑' : '') + '</td><td>' + (r.gilded ? '<span class="gilded">' + esc(r.name) + ' ✨</span>' : esc(r.name)) + (r.player ? '' : ' <span class="muted">(legend)</span>') + '</td><td>' + r.level + '</td><td>' + esc(r.charClass) + '</td><td>' + (r.clanTag ? '[' + esc(r.clanTag) + ']' : '—') + '</td><td>' + r.rating + '</td><td>' + r.fame + '</td><td>' + r.pvpWins + 'W/' + r.pvpLosses + 'L</td></tr>').join('') + '</table>';
}
function renderPvp(me) {
  const rivals = allFighters().filter(f => f.id !== me.id);
  $('rivalList').innerHTML = rivals.length ? rivals.map(f =>
    '<div class="fighter"><div><strong>' + gildedName(f) + '</strong> <span class="muted small">Lvl ' + f.level + ' ' + esc(classById(f.charClass).name) + ' · 🎖️ ' + f.rating + ' · 🏆 ' + f.fame + (f.atInn ? ' · 🛡️ at Inn (protected)' : '') + '</span></div>' +
    '<button class="btn" data-duel="' + f.id + '"' + (f.atInn ? ' disabled' : '') + '>Duel (2 turns)</button></div>').join('') : '<p class="muted">No rivals yet — add a profile below, import a friend’s save, or (in remote mode) wait for other players to join.</p>';
  document.querySelectorAll('[data-duel]').forEach(b => b.addEventListener('click', () => pvpDuel(b.getAttribute('data-duel'))));
  $('rankBoard').innerHTML = boardTable(rankedBoard(), false);
}
function renderHall() { $('hallList').innerHTML = boardTable(rankedBoard(), true); }
function renderHistory() {
  $('historyList').innerHTML = state.history.length ? state.history.map(h => '<div class="fighter"><div>' + esc(h.text) + '</div><span class="muted small">' + esc(h.when || '') + '</span></div>').join('') : '<p class="muted">No bouts yet.</p>';
}

/* ---------------- Actions ---------------- */
async function arenaFight(idx) {
  const me = active(); if (!me) return;
  if (me.hp <= 0) { toast('You are knocked out — rest at the Red Dragon Inn first.'); return; }
  const opp = OPPONENTS[idx];
  if (!spendTurns(me, opp.turns || 1)) { renderAll(); return; }
  const r = simulateFight(me, opp, false);
  const log = r.log.slice();
  me.hp = r.attackerHpLeft;
  if (r.won) {
    me.wins++;
    normalizeFighter(me);
    let g = opp.gold, x = opp.xp;
    const notes = [];
    if (me.buffs.goldDoubleNext) { g *= 2; me.buffs.goldDoubleNext = false; notes.push('✨ Golden Charm doubled the gold!'); }
    if (me.buffs.suiteFights > 0) { g = Math.round(g * 1.25); x = Math.round(x * 1.25); me.buffs.suiteFights--; notes.push('🛋️ Luxury Suite bonus: +25% gold & XP.'); }
    if (me.buffs.xpFights > 0) { x = Math.round(x * 1.5); me.buffs.xpFights--; notes.push('🧪 XP Tonic: +50% XP.'); }
    const pm = prestigeMult(me);
    if (pm > 1) { g = Math.round(g * pm); x = Math.round(x * pm); notes.push('👑 Prestige bonus applied (+' + Math.round(me.prestige * 10) + '%).'); }
    me.gold += g; me.fame += opp.fame;
    log.push('🏆 Victory! +' + g + ' gold, +' + opp.fame + ' fame, +' + x + ' XP.');
    notes.forEach(n => log.push(n));
    gainXp(me, x, log);
  } else { me.losses++; log.push('💀 Defeat. Heal at the Red Dragon Inn and try a weaker opponent.'); }
  await recordFight(me, { type: 'arena', opponent: opp.name, won: r.won, text: (r.won ? 'Beat ' : 'Lost to ') + opp.name + ' in ' + r.rounds + ' rounds', when: new Date().toLocaleString() });
  if (!remoteMode) { /* recordFight already saved */ }
  renderAll();
  const foughtBtn = document.querySelector('[data-arena="' + idx + '"]');
  showInlineLog(foughtBtn ? foughtBtn.closest('.opp') : null, log.join('\n'));
}
async function buyItem(id) {
  const me = active(); const item = SHOP.find(i => i.id === id); if (!me || !item) return;
  if (me.gold < item.price) { toast('Not enough gold.'); return; }
  me.gold -= item.price; me.inventory.push(id); toast('Bought ' + item.name + '.');
  await persistFighter(me); renderAll();
}
async function equipItem(id) {
  const me = active(); const item = SHOP.find(i => i.id === id); if (!me || !item) return;
  me.equipped[item.slot] = id; me.hp = Math.min(me.hp, effectiveStats(me).maxHp);
  await persistFighter(me); renderAll();
}
async function pvpDuel(defenderId) {
  const me = active(); if (!me) return;
  const defender = allFighters().find(f => f.id === defenderId);
  if (!defender) return;
  if (defender.atInn) { toast(defender.name + ' is resting at the Red Dragon Inn and cannot be dueled.'); return; }
  if (me.hp <= 0 || defender.hp <= 0) { toast('A fighter with 0 HP cannot duel — heal at the Inn first.'); return; }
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
  state.history.unshift({ type: 'pvp', text: 'PvP: ' + me.name + ' vs ' + defender.name + ' — ' + winner.name + ' won', when: new Date().toLocaleString() });
  if (!remoteMode) saveLocal();
  renderAll();
  let anchor = null;
  if (source === 'random') anchor = document.querySelector('.pvp-hero');
  else { const duelBtn = document.querySelector('[data-duel="' + defender.id + '"]'); anchor = duelBtn ? duelBtn.closest('.fighter') : document.querySelector('.pvp-hero'); }
  showInlineLog(anchor, log.join('\n'));
}

/* ---------------- Wire up ---------------- */
function fillSelects() {
  const cls = CLASSES.map(c => '<option value="' + c.id + '">' + c.name + '</option>').join('');
  const fac = FACTIONS.map(f => '<option value="' + f.id + '">' + f.name + '</option>').join('');
  $('classSelect').innerHTML = cls; $('factionSelect').innerHTML = fac;
  $('rivalClassSelect').innerHTML = cls; $('rivalFactionSelect').innerHTML = fac;
  const update = () => { $('classBlurb').textContent = classById($('classSelect').value).blurb; };
  $('classSelect').addEventListener('change', update); update();
}
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('active')); b.classList.add('active');
  document.querySelectorAll('.tabpane').forEach(p => p.classList.toggle('hidden', p.getAttribute('data-pane') !== b.getAttribute('data-tab')));
}));
document.querySelectorAll('[data-stat]').forEach(b => b.addEventListener('click', async () => {
  const me = active(); if (!me) return;
  if (!spendTurns(me, 1)) { renderAll(); return; }
  const stat = b.getAttribute('data-stat'); me[stat] += 1;
  const log = ['You train ' + stat.toUpperCase() + ' → ' + me[stat] + '.'];
  gainXp(me, Math.round(15 * prestigeMult(me)), log);
  $('trainLog').textContent = log.join('\n');
  await persistFighter(me); renderAll(); $('trainLog').textContent = log.join('\n');
  try { $('trainLog').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
}));
$('createForm').addEventListener('submit', async e => {
  e.preventDefault(); const fd = new FormData(e.target);
  const f = await createFighterFlow(fd.get('name'), fd.get('charClass'), fd.get('faction'), fd.get('description'), true);
  toast('Welcome to the arena, ' + f.name + '!'); e.target.reset(); fillSelects(); renderAll();
});
$('addRivalForm').addEventListener('submit', async e => {
  e.preventDefault(); const fd = new FormData(e.target);
  const f = await createFighterFlow(fd.get('name'), fd.get('charClass'), fd.get('faction'), '', false);
  toast('Added fighter profile: ' + f.name); e.target.reset(); fillSelects(); renderAll();
});
$('clanForm').addEventListener('submit', async e => {
  e.preventDefault(); const me = active(); if (!me) return;
  if (me.gold < 200) { toast('Founding a clan costs 200 gold — you have ' + me.gold + '.'); return; }
  const fd = new FormData(e.target); me.gold -= 200; me.clanName = fd.get('clanName'); me.clanTag = String(fd.get('clanTag')).toUpperCase();
  toast('Clan founded: [' + me.clanTag + '] ' + me.clanName);
  await persistFighter(me); renderAll();
});
$('btnInnRest').addEventListener('click', async () => {
  const me = active(); if (!me) return;
  if (me.atInn) { toast('You are already resting at the Red Dragon Inn.'); return; }
  if (me.gold < 10) { toast('Resting at the Inn costs 10 gold — you only have ' + me.gold + '. Win a bout in the Arena to earn more.'); return; }
  me.gold -= 10;
  me.atInn = true; me.hp = effectiveStats(me).maxHp; me.turns = maxTurnsFor(me); me.lastTurnAt = Date.now();
  toast('You rest at the Red Dragon Inn (-10 gold): fully healed, turns restored, safe from duels.');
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
  if (!spendTurns(me, 2)) { renderAll(); return; }
  toast('🎲 Matched against ' + opp.name + ' (Lvl ' + opp.level + ', rating ' + opp.rating + ')!');
  await runPvp(me, opp, 'random');
});
$('btnSwitch').addEventListener('click', () => { state.activeId = null; if (!remoteMode) saveLocal(); renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('btnRefreshRemote').addEventListener('click', refreshRemote);
$('btnExportOne').addEventListener('click', () => {
  const me = active(); if (!me) return;
  const blob = new Blob([JSON.stringify({ fighters: [me], history: state.history }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'arenascape-' + me.name.replace(/\s+/g, '-').toLowerCase() + '.json'; a.click(); URL.revokeObjectURL(a.href);
});
$('importFile').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  file.text().then(txt => {
    try {
      const data = JSON.parse(txt);
      const incoming = Array.isArray(data) ? data : (data.fighters || [data]);
      let added = 0;
      incoming.forEach(f => { if (f && f.name && !state.fighters.some(x => x.id === f.id)) { state.fighters.push(f); added++; } });
      saveLocal(); toast('Imported ' + added + ' fighter(s). Note: imports are local — in remote mode, create fighters on the server to share them.');
      renderAll();
    } catch (err) { toast('That file is not a valid ArenaScape save.'); }
  });
});

/* Boot */
(async function boot() { fillSelects(); await initRemote(); renderAll(); })();
