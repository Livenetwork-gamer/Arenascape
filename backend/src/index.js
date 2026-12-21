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
//   GET    /leaderboard                      rank board (rating desc, fame desc)
//   GET    /pvp/random-opponent?fighterId=   random matchmaking (query version)
//   POST   /pvp/matchmake  { fighterId }     random matchmaking (POST version)
//   POST   /pvp/result     { winnerId, loserId }  record a PvP result on BOTH fighters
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

      if (path === '/leaderboard' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM fighters ORDER BY rating DESC, fame DESC').all();
        return json((results || []).map(rowToFighter).map((f, i) => Object.assign({ rank: i + 1 }, f)));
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
