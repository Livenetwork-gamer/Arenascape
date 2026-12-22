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
const GAME_VERSION = '2.0.3b';
const CLASSES = [
  { id: 'knight', name: 'Knight', blurb: 'Balanced and tough. +2 Defense, +1 Attack.', bonus: { defense: 2, attack: 1 } },
  { id: 'duelist', name: 'Duelist', blurb: 'A pure Attack specialist — lands hits more often than anyone. +3 Attack.', bonus: { attack: 3 } },
  { id: 'ranger', name: 'Ranger', blurb: 'Hardy skirmisher. +2 Attack, +1 Defense, +5 max HP.', bonus: { attack: 2, defense: 1, hp: 5 } },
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
    f.xp -= need; f.level += 1; f.maxHp += 4; f.hp = effectiveStats(f).maxHp; need = f.level * 100;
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
  // Visibility first: renderHud measures the HUD for the scroll-linked
  // collapse (v2.0.3b), and a display:none HUD measures 0.
  $('lobby').classList.toggle('hidden', Boolean(me));
  $('game').classList.toggle('hidden', !me);
  $('hud').classList.toggle('hidden', !me);
  renderAccount();
  $('fabNav').classList.toggle('hidden', !me);
  buildFabMenu();
  renderLobby();
  if (me) { allFighters().forEach(normalizeFighter); regenTurns(me); renderHud(me); renderOpponents(); renderShop(me); renderInn(me); renderClan(me); renderUpgrades(me); renderPvp(me); renderHall(); renderHistory(); }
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
  return '<div class="fighter"><div><strong>' + gildedName(f) + '</strong>' + ' <span class="muted">Lvl ' + f.level + ' ' + esc(classById(f.charClass).name) + ' · ' + esc(factionById(f.faction).name) + (f.clanName ? ' · [' + esc(f.clanTag) + ']' : '') + (f.atInn ? ' · 🛡️ at Inn' : '') + '</span><br><span class="muted small">🏆 ' + f.fame + ' fame · 🎖️ ' + f.rating + ' rating · 🪙 ' + f.gold + ' gold · PvP ' + f.pvpWins + 'W/' + f.pvpLosses + 'L</span>' + (f.description ? '<br><span class="muted small">“' + esc(f.description) + '”</span>' : '') + (f.owner ? '<br><span class="muted small">by ' + esc(f.owner) + (f.owner === sessionUser ? ' (you)' : '') + '</span>' : '') + '</div>' +
    '<div class="row wrap">' + (showPlay && !ownedByOther ? '<button class="btn primary" data-play="' + f.id + '">PLAY</button>' : '') + '<button class="btn" data-view="' + f.id + '">👁 View</button></div></div>';
}
function viewFighter(id) {
  const f = allFighters().find(x => x.id === id); if (!f) return;
  normalizeFighter(f);
  const s = effectiveStats(f);
  const gear = Object.entries(f.equipped || {}).map(([slot, itemId]) => {
    const item = SHOP.find(i => i.id === itemId); if (!item) return '';
    const ench = (f.enchants && f.enchants[itemId]) || 0;
    const bonus = Object.entries(item.bonus).map(([k, v]) => '+' + v + ' ' + k.toUpperCase()).join(', ');
    return '<div class="fighter"><div><strong>' + (item.legendary ? '🌟 ' : '') + esc(item.name) + (ench ? ' +' + ench : '') + '</strong> <span class="muted small">(' + slot + ') ' + bonus + '</span></div></div>';
  }).filter(Boolean).join('');
  $('profileBody').innerHTML =
    '<h2>' + gildedName(f) + '</h2>' +
    '<p class="muted">' + esc(classById(f.charClass).name) + ' · ' + esc(factionById(f.faction).name) + (f.clanName ? ' · [' + esc(f.clanTag) + '] ' + esc(f.clanName) : '') + (f.atInn ? ' · 🛡️ at the Inn' : '') + '</p>' +
    (f.description ? '<p>“' + esc(f.description) + '”</p>' : '') +
    '<div class="stat-grid">' +
    '<div>⭐ Level<br><b>' + f.level + '</b></div><div>❤️ HP<br><b>' + f.hp + '/' + s.maxHp + '</b></div><div>⚔️ Attack<br><b>' + s.attack + '</b></div><div>💪 Strength<br><b>' + s.strength + '</b></div><div>🛡️ Defense<br><b>' + s.defense + '</b></div><div>🏆 Fame<br><b>' + f.fame + '</b></div><div>🎖️ Rating<br><b>' + f.rating + '</b></div><div>🪙 Gold<br><b>' + f.gold + '</b></div>' +
    '<div>Arena<br><b>' + f.wins + 'W / ' + f.losses + 'L</b></div><div>PvP<br><b>' + f.pvpWins + 'W / ' + f.pvpLosses + 'L</b></div>' + (f.prestige ? '<div>👑 Prestige<br><b>' + f.prestige + '</b></div>' : '') + '<div>⚡ Turn cap<br><b>' + maxTurnsFor(f) + '</b></div>' +
    '</div>' +
    '<h3>Equipped gear</h3>' + (gear || '<p class="muted">Nothing equipped.</p>') +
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
  $('opponentList').innerHTML = OPPONENTS.map((o, i) => {
    const t = o.turns || 1;
    const tag = t >= 5 ? ' <span class="pill">☠️ RAID BOSS</span>' : t === 3 ? ' <span class="pill">💀 BOSS</span>' : t === 2 ? ' <span class="pill">⚔️ ELITE</span>' : '';
    const btnCls = t >= 3 ? 'btn danger' : t === 2 ? 'btn elite' : 'btn primary';
    let odds = '';
    if (me) {
      if (me.hp <= 0) odds = '<br><span class="odds-bad">You are knocked out — heal at the Inn before fighting.</span>';
      else { const c = winChance(me, o); const band = c >= 75 ? ['odds-good', '🟢 Favoured'] : c >= 45 ? ['odds-even', '🟡 Even'] : c >= 20 ? ['odds-risky', '🟠 Risky'] : ['odds-bad', '🔴 Deadly']; odds = '<br><span class="' + band[0] + '">Your odds: ~' + c + '% — ' + band[1] + '</span>'; }
    }
    const fi = me ? fatigueInfo(me, o) : { mult: 1, count: 0 };
    const farm = fi.mult < 1 ? '<br><span class="odds-risky">🌾 Farmed ' + fi.count + '× recently — your gold/XP at ' + Math.round(fi.mult * 100) + '% (resets after 4h away)</span>' : '';
    return '<div class="opp' + (t === 2 ? ' tier-elite' : t === 3 ? ' tier-boss' : t >= 5 ? ' tier-raid' : '') + '"><strong>' + esc(o.name) + '</strong>' + tag + '<br><span class="muted small">Level ' + o.level + ' · HP ' + o.hp + ' · ATK ' + o.attack + ' / STR ' + o.strength + ' / DEF ' + o.defense + '<br>Reward: ' + o.gold + 'g · ' + o.xp + ' XP · ' + o.fame + ' fame</span>' + odds + farm + '<br><br><button class="' + btnCls + '" data-arena="' + i + '"' + (me && me.atInn ? ' disabled title="Check out of the Inn to fight"' : '') + '>Fight (' + t + (t === 1 ? ' turn' : ' turns') + ')' + (t >= 3 ? ' ⚠️' : '') + '</button></div>';
  }).join('');
  document.querySelectorAll('[data-arena]').forEach(b => b.addEventListener('click', () => arenaFight(Number(b.getAttribute('data-arena')))));
}
const SLOT_LABELS = { weapon: '⚔️ Weapons', armor: '🛡️ Armor', amulet: '📿 Amulets', boots: '🥾 Boots' };
function renderShop(me) {
  $('shopList').innerHTML = ['weapon', 'armor', 'amulet', 'boots'].map(slot => {
    const items = SHOP.filter(i => i.slot === slot);
    return '<h3 class="shop-group">' + SLOT_LABELS[slot] + '</h3>' + items.map(item => {
      const owned = (me.inventory || []).includes(item.id);
      const bonus = Object.entries(item.bonus).map(([k, v]) => '+' + v + ' ' + k.toUpperCase()).join(', ');
      const eqItem = me.equipped && me.equipped[slot] ? SHOP.find(i => i.id === me.equipped[slot]) : null;
      let cmp = '';
      if (eqItem && eqItem.id === item.id) cmp = '<br><span class="muted small">Currently equipped.</span>';
      else if (eqItem) {
        const parts = [];
        ['attack', 'strength', 'defense', 'hp'].forEach(k => { const d = (item.bonus[k] || 0) - (eqItem.bonus[k] || 0); if (d) parts.push('<span class="' + (d > 0 ? 'delta-up' : 'delta-down') + '">' + (d > 0 ? '+' : '') + d + ' ' + k.toUpperCase() + '</span>'); });
        cmp = '<br><span class="muted small">Equipped: ' + esc(eqItem.name) + (parts.length ? ' → ' + parts.join(', ') : ' → no stat change') + '</span>';
      }
      const need = item.price - me.gold;
      return '<div class="item' + (item.legendary ? ' legendary' : '') + '"><strong>' + esc(item.name) + '</strong> <span class="muted small">(' + item.slot + ')</span>' + (item.legendary ? ' <span class="pill legendary">🌟 LEGENDARY</span>' : '') + '<br><span class="muted small">' + bonus + ' · ' + item.price + 'g</span>' + cmp + '<br><span class="muted small">🔮 Enchant raises ' + String(primaryBonusKey(item)).toUpperCase() + '</span><br><br>' +
        (owned ? '<span class="pill">Owned</span>' : '<button class="btn" data-buy="' + item.id + '"' + (me.gold < item.price ? ' disabled' : '') + '>Buy — ' + item.price + 'g</button>' + (need > 0 ? ' <span class="muted small">need ' + need + ' more gold</span>' : '')) + '</div>';
    }).join('');
  }).join('');
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyItem(b.getAttribute('data-buy'))));
  const inv = (me.inventory || []).map(id => SHOP.find(i => i.id === id)).filter(Boolean);
  $('inventoryList').innerHTML = inv.length ? inv.map(item => {
    const eq = me.equipped && me.equipped[item.slot] === item.id;
    const ench = (me.enchants && me.enchants[item.id]) || 0;
    return '<div class="fighter"><div><strong>' + (item.legendary ? '🌟 ' : '') + esc(item.name) + (ench ? ' +' + ench : '') + '</strong> <span class="muted small">(' + item.slot + ')</span></div><div class="row wrap"><button class="btn' + (eq ? ' equipped' : '') + '" data-equip="' + item.id + '">' + (eq ? 'EQUIPPED' : 'Equip') + '</button><button class="btn" data-sell="' + item.id + '">Sell — ' + Math.floor(item.price / 2) + 'g</button></div></div>';
  }).join('') : '<p class="muted">Nothing yet — buy something above.</p>';
  document.querySelectorAll('[data-equip]').forEach(b => b.addEventListener('click', () => equipItem(b.getAttribute('data-equip'))));
  document.querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => sellItem(b.getAttribute('data-sell'))));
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
    let total = 0; for (let l = lvl; l < 10; l++) total += 250 * (l + 1);
    return '<div class="fighter"><div><strong>' + (item.legendary ? '🌟 ' : '') + esc(item.name) + (lvl ? ' +' + lvl : '') + '</strong> <span class="muted small">each level adds +1 ' + String(pk).toUpperCase() + (lvl >= 10 ? ' · MAXED' : ' · next level ' + cost + 'g · total to max: ' + total + 'g') + '</span></div>' +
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

/* ---------------- Actions ---------------- */
async function arenaFight(idx) {
  if (busy) return;
  const me = active(); if (!me) return;
  if (me.atInn) { toast('You are checked in at the Red Dragon Inn — check out to fight.'); return; }
  if (me.hp <= 0) { toast('You are knocked out — rest at the Red Dragon Inn first.'); return; }
  const opp = OPPONENTS[idx];
  const t = opp.turns || 1;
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
  if (me.gold < item.price) { toast('Not enough gold — you need ' + (item.price - me.gold) + ' more.'); return; }
  if (item.price >= 500 && !await confirmAsync('Buy ' + item.name + ' for ' + item.price + ' gold?', 'Buy')) return;
  me.gold -= item.price; me.inventory.push(id); toast('Bought ' + item.name + ' — equip it from your Inventory below.');
  await persistFighter(me); renderAll();
}
async function equipItem(id) {
  const me = active(); const item = SHOP.find(i => i.id === id); if (!me || !item) return;
  const before = effectiveStats(me).maxHp;
  me.equipped[item.slot] = id;
  const after = effectiveStats(me).maxHp;
  me.hp = Math.max(1, Math.min(after, me.hp + (after - before)));
  await persistFighter(me); renderAll();
}
async function sellItem(id) {
  if (busy) return;
  const me = active(); const item = SHOP.find(i => i.id === id); if (!me || !item) return;
  normalizeFighter(me);
  const value = Math.floor(item.price / 2);
  const ench = (me.enchants && me.enchants[id]) || 0;
  if (!await confirmAsync('Sell ' + item.name + ' for ' + value + ' gold?' + (ench ? ' Its +' + ench + ' enchantment will be lost.' : ''), 'Sell')) return;
  if (me.equipped && me.equipped[item.slot] === id) delete me.equipped[item.slot];
  me.inventory = (me.inventory || []).filter(x => x !== id);
  if (me.enchants) delete me.enchants[id];
  me.gold += value;
  me.hp = Math.min(me.hp, effectiveStats(me).maxHp);
  toast('Sold ' + item.name + ' for ' + value + ' gold.');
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
  const inSlot = SHOP.filter(i => i.slot === slot);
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
  const equipped = {}, enchants = {}, inventory = [];
  const maxEnch = level < 8 ? 0 : Math.min(5, Math.floor((level - 6) / 3));
  ['weapon', 'armor', 'amulet', 'boots'].forEach(slot => {
    const item = rollBotItem(slot, level);
    equipped[slot] = item.id; inventory.push(item.id);
    if (maxEnch > 0 && Math.random() < 0.4) enchants[item.id] = randInt(1, maxEnch);
  });
  return {
    id: 'bot', name: '🤖 ' + pickRand(BOT_NAMES) + ' (Bot)',
    charClass: cls.id, faction: pickRand(FACTIONS).id, description: '',
    level, xp: 0, gold: 0, fame: 0,
    rating: Math.max(100, challenger.rating + randInt(-120, 120)),
    hp: maxHp, maxHp, attack, strength, defense,
    turns: MAX_TURNS, lastTurnAt: Date.now(), inventory, equipped,
    clanName: null, clanTag: null, atInn: false,
    wins: 0, losses: 0, pvpWins: 0, pvpLosses: 0,
    turnCapBonus: 0, enchants, potions: { draught: 0, tonic: 0, charm: 0 },
    buffs: { xpFights: 0, goldDoubleNext: false, suiteFights: 0 }, prestige: 0, gildedUntil: 0, fatigue: {}, owner: null,
    createdAt: new Date().toISOString()
  };
}
function botView(bot) {
  const eff = effectiveStats(bot);
  return {
    name: bot.name, charClass: bot.charClass, faction: bot.faction, level: bot.level, rating: bot.rating,
    hp: eff.maxHp, attack: eff.attack, strength: eff.strength, defense: eff.defense,
    gear: Object.entries(bot.equipped || {}).map(([slot, itemId]) => { const item = SHOP.find(i => i.id === itemId); return item ? { slot, name: item.name } : null; }).filter(Boolean)
  };
}
function botCardHtml(bot) {
  const gear = (bot.gear || []).map(g => esc(g.name)).join(' · ');
  return '<div class="fighter"><div><strong>' + esc(bot.name) + '</strong> <span class="muted small">Lvl ' + bot.level + ' ' + esc(classById(bot.charClass).name) + ' · ' + esc(factionById(bot.faction).name) + ' · 🎖️ ' + bot.rating + ' rating</span>' + (gear ? '<br><span class="muted small">🛡️ Gear: ' + gear + '</span>' : '') + '</div></div>';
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
  const eff = effectiveStats(bot);
  const defender = { name: bot.name, hp: eff.maxHp, attack: eff.attack, strength: eff.strength, defense: eff.defense };
  const r = simulateFight(me, defender, false);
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
  const update = () => { $('classBlurb').textContent = classById($('classSelect').value).blurb; };
  $('classSelect').addEventListener('change', update); update();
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
(async function boot() { const vt = $('versionTag'); if (vt) vt.textContent = 'v' + GAME_VERSION; fillSelects(); await initRemote(); await autoLinkFighters(); renderAll(); })();
