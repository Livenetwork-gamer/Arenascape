# ArenaScape

A recreation of the classic Tip.It text-based browser arena RPG (RuneScape-inspired),
rebuilt as a modern, polished single-page game that runs **entirely on GitHub Pages** —
plus an optional real backend so everyone's progress can sync across devices and
players can duel **random real players** in PvP.

## What's in the game

- **Character creation** — name, 4 classes (Knight, Duelist, Ranger, Battle Mage),
  4 factions (Ember Court, Azure Covenant, Verdant Pact, Obsidian Order), description
- **Training** — Strength / Attack / Defense, 1 turn per session
- **Arena** — 14 opponents in four tiers: 1-turn regulars, ⚔️ Elites (2 turns), 💀 Bosses (3 turns) and ☠️ Raid Bosses (5 turns), with full 2.5×-per-step compounding on stats and payouts; round-by-round combat logs, gold / XP / fame rewards, leveling
- **Timed event boss** — 🎆 **Father Time**, a beatable 5-turn event boss pinned to the top of the Arena (Dec 25, 8:00 AM ET – Jan 2): 800g / 1,000 XP / 200 fame per win, a 20% chance of a random crafting material, and a 10% chance at the event-exclusive **New Year's Stash** amulet (+15 STR / +45 HP; turns regenerate 10–30% faster while equipped — never sold, forged or dropped anywhere else). The arena wears a New Year's theme until the event ends
- **Diminishing returns** — repeated wins against the same arena opponent taper its gold & XP (100% for wins 1–3, 75% for 4–6, 50% for 7–10, 25% beyond; fame untouched; per-opponent counter resets after 4 hours)
- **Gold sinks (Upgrades tab)** — permanent max-turn upgrades (500g, tripling per level, up to +8), 40g turn refills, consumables (Healing Draught 25g, XP Tonic 100g, Golden Charm 150g), gear enchantments (+1 main stat per level, 250g × level, max +10), Prestige at level 10+ (+10% gold/XP per prestige; resets level/stats, keeps gold & gear), gilded name (500g / 7 days), the Inn's Luxury Suite (100g, +25% gold/XP for 3 wins) and Inn Dice gambling (beat the house's die, ties lose)
- **Equipment shop** — 18 items across weapon / armor / amulet / boots slots, buy & equip — including 6 🌟 **Legendary** endgame items (1,600–5,000 gold)
- **Turns** — 12 max, regenerating 1 every 5 minutes; resting at the Inn restores them
- **Red Dragon Inn** — resting costs **10 gold**: full heal + turns restored, and while checked in you are **safe from PvP duels**
- **Clans** — found a clan for 200 gold; your tag shows on the rank board
- **Hall of Fame** — player fighters ranked alongside the arena legends
- **PvP section** — challenge a specific rival, a **Multiplayer Rank Board**
  (Elo-style rating, everyone starts at 1000), **random matchmaking** (below),
  and **bot duels** against generated opponents with random stats and gear
  (server-generated and server-rolled; full fame/gold, half rating)
- **Accounts & profiles** — lightweight register/login (username + SHA-256-hashed password,
  stored server-side); fighters are **owned** by that account and only
  it can press PLAY for them; fighters link to your account automatically when you log in —
  there is no claim step; every
  fighter has a read-only 👁 View profile (stats, gear, records, owner)
- **Fair-play protections** — new fighters start safe at the Inn, duels are limited to fighters
  within 5 levels of each other, and fighters below level 3 can't be dueled at all
- **Help & patch notes** — a full in-game Help tab (stats, combat math, boss/Inn/PvP rules,
  exactly what Prestige keeps vs resets) and a changelog in the Lobby; the game version
  (currently **v2.5.1a**) shows next to the Lobby title

## Two ways to save — read this first

| Mode | How it works | Shared across devices? |
|---|---|---|
| **Local (default)** | No backend configured. Everything saves in the browser's `localStorage` on that device. Works instantly on GitHub Pages with zero setup. | ❌ No — per browser/device |
| **Remote (backend)** | Set `CONFIG.API_BASE_URL` in `js/game.js` to your deployed Worker URL. Fighters, leaderboard and PvP are read/written through the API and stored in Cloudflare D1. | ✅ Yes — one shared database for everyone |

> **GitHub Pages is static-only.** It serves HTML/CSS/JS files. It **cannot** run a
> backend, run a database, or save shared multiplayer progress on its own.
> That's why the backend lives separately on Cloudflare (free tier) — GitHub
> hosts the game, Cloudflare hosts the shared data. Both are free.

---

## Part 1 — Go live on GitHub Pages (the game itself)

You need a GitHub account. No username is baked into these files — wherever you
see `<username>` below, use your own.

1. **Create the repo**
   - Go to https://github.com/new
   - Repository name: `arenascape` (or anything you like)
   - Public, then **Create repository**

2. **Push these files** (from this folder, using Git on your computer):
   ```bash
   cd arenascape-github
   git init
   git add .
   git commit -m "ArenaScape"
   git branch -M main
   git remote add origin https://github.com/<username>/arenascape.git
   git push -u origin main
   ```
   *No Git?* You can also use GitHub's web UI: in the new repo, **Add file → Upload files**
   and drag in `index.html`, `css/`, `js/`, `backend/`, and this `README.md`, keeping the folder structure.

3. **Enable GitHub Pages**
   - In the repo: **Settings → Pages**
   - Under "Build and deployment", Source: **Deploy from a branch**
   - Branch: **main**, folder: **/ (root)**, then **Save**

4. **Play it** — after a minute or two your game is live at:
   ```
   https://<username>.github.io/arenascape/
   ```
   (If you named the repo something else, replace `arenascape` with that name.)

At this point the game is fully playable in **local mode**: progress saves in
each player's own browser, the rank board ranks profiles saved/imported on that
device, and PvP random matchmaking picks a random local profile.

---

## Part 2 — Backend deploy (shared progress + real random PvP)

Stack chosen: **Cloudflare Worker + D1 (SQLite)**.
Why: one free deploy hosts both the API code and the database, no separate
client library or API keys in the frontend, generous free tier, and it speaks
plain JSON over HTTPS — which is all a GitHub Pages frontend can call.
No real credentials or secrets are in this repo; the Worker talks to D1 through
a binding configured in `wrangler.toml`, not a password in code.

### Steps

1. Create a free account at https://cloudflare.com (if you don't have one).
2. Install Wrangler and log in:
   ```bash
   cd backend
   npm install
   npx wrangler login
   ```
3. Create the database (note the `database_id` it prints):
   ```bash
   npx wrangler d1 create arenascape-db
   ```
4. Paste that `database_id` into `backend/wrangler.toml`, replacing
   `REPLACE_WITH_YOUR_D1_DATABASE_ID`.
5. Create the tables:
   ```bash
   npx wrangler d1 execute arenascape-db --remote --file=./schema.sql
   ```
6. Deploy the API:
   ```bash
   npx wrangler deploy
   ```
   Wrangler prints your API URL, e.g. `https://arenascape-api.<you>.workers.dev`
7. **Connect the game to it:** open `js/game.js`, set at the top:
   ```js
   const CONFIG = {
     API_BASE_URL: 'https://arenascape-api.<you>.workers.dev'
   };
   ```
   Commit and push that change. GitHub Pages redeploys automatically.
   The header badge in-game switches to **"Server save (shared multiplayer)"**.
   If the API is unreachable, the game automatically falls back to local saves.

### API endpoints

| Method & path | Purpose |
|---|---|
| `GET /health` | Health check |
| `GET /fighters` | List all fighters |
| `POST /fighters` | Create a fighter |
| `GET /fighters/:id` | Get one fighter |
| `PUT /fighters/:id` | Update / save a fighter (stats, gear, gold, Inn status, clan…) |
| `POST /fights` | Record an arena fight / history entry for a fighter |
| `GET /leaderboard` | Multiplayer rank board, ordered by rating then fame |
| `GET /pvp/random-opponent?fighterId=<id>` | **Random matchmaking** (see below) |
| `POST /pvp/matchmake` `{ fighterId }` | Same matchmaking, POST form |
| `POST /pvp/result` `{ winnerId, loserId }` | Record a PvP result on **both** fighters |
| `POST /pvp/bot-fight` `{ fighterId }` | Server-generated bot duel: random stats/gear near your level, server-rolled, full fame/gold at half rating; the bot is never saved |
| `POST /accounts` `{ username, passHash }` | Register an account (201; 409 if the name is taken) |
| `POST /accounts/login` `{ username, passHash }` | Log in (200 `{ ok: true, username }`; 401 on bad credentials) |

### Random PvP matchmaking — how it flows

1. Player taps **🎲 Fight a Random Player** in the PvP section (costs 2 turns).
2. Frontend calls `GET /pvp/random-opponent?fighterId=<their fighter id>`
   (or `POST /pvp/matchmake`).
3. The Worker queries the shared D1 database for eligible opponents:
   - **not** the requester,
   - **not** resting at the Red Dragon Inn (`at_inn = 0`),
   - HP above 0.
4. It prefers a fair fight: candidates are sorted by closeness of level and
   rating to the requester, the nearer half is kept, and one is picked
   **randomly** from that pool — so you get a real, unpredictable player,
   not the same opponent every time.
5. The duel is simulated, and the frontend posts `POST /pvp/result`.
   The server — not the client — applies the outcome to **both** fighters:
   winner +1 PvP win, +6 fame, +25 gold, Elo rating up; loser +1 PvP loss,
   −10 gold (min 0), Elo rating down; a fight-history row is written for both.
   Because the defender's record updates on the server, players can climb
   (or fall) on the rank board **while they're away**.
6. **Offline/local fallback:** with no backend configured, the same button
   picks a random eligible locally-saved profile (same Inn/HP exclusions,
   same near-level preference) and records the result locally.

> Note on trust: this is a friendly fan game, so the API is intentionally
> simple and unauthenticated — anyone with the API URL can read/write fighters.
> Don't store anything sensitive in fighter descriptions.

## Repo layout

```
index.html            the game page
css/styles.css        styling
js/game.js            all game logic; CONFIG.API_BASE_URL at the top
backend/
  src/index.js        Cloudflare Worker API (all endpoints above)
  schema.sql          D1 tables: fighters, fights
  wrangler.toml       Worker + D1 binding config (add your database_id)
  package.json        wrangler dev/deploy scripts
README.md             this file
```

## Local test (before pushing)

```bash
cd arenascape-github
python3 -m http.server 8000
# open http://localhost:8000
```

Create a fighter, win an arena bout, train, buy/equip an item, rest at the Inn,
add a second profile in PvP and try **Fight a Random Player**.
