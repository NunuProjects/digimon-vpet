# Digimon V-Pet

Static browser V-pet. GitHub Pages can still host the single-player game from the repo root at `/digimon-vpet/`. The same folder can also be served by the optional Cloudflare Worker in `worker/`.

No build step is required for the game itself. Serve the folder over HTTP so the browser can load the JSON data files. Paths are relative.

This repo publishes the playable site, the JSON roster, the animation set in `assets/animations/`, and the optional online server.

## Core V-pet Systems

- Care actions: Feed, Train, Clean, Sleep, Scold/Praise
- Core stats that decay/rise over time: Hunger, Strength, Weight, Happiness, Discipline, Energy, Mistakes
- Time-based care loop (stats change even when the game is closed)
- Evolution system with conditions (stats, care quality, time, mistakes, special items)
- Branching evolutions (same Digimon can go different routes)
- Death / Game Over if neglected too long
- Digivice-style interface (simple, focused on one Digimon at a time)

## Play

Hatch an egg, care for one partner, and keep the save in this browser.

The home screen shows the partner in a habitat. Care buttons sit under the pet. The bottom bar opens Status, Story, Collection, and More. Arrow keys, Enter, and Esc still work. On the egg screen, the side buttons change the egg and Hatch starts the partner.

## Expansion

More opens Storage, Farm, Quests, Colosseum, Raid, Shop, and Evolve. Each mode has its own icon.

Storage keeps extra partners. A stored partner does not age, starve, or die. The Farm is a shared pasture with rest, play, and forage once the matching upgrades are bought. Quests are six areas with visible ladders, a boss, a first-clear reward, and a smaller repeat reward. Later areas stay locked until the previous one is cleared. The Colosseum runs Rookie, Champion, and Ultimate cups with round tracking, trophies, a daily entry limit, and a smaller prize after the first win. Raids have several bosses with telegraphed attacks. Solo play works offline. Online raids show the party and shared boss health, and co-op pays a bonus. Data is the shop currency. The shop is split into food, training, care, farm upgrades, and decorations. When a partner's life ends, the next egg inherits a named trait based on that life, plus a capped bonus and a lineage history.

Alternate evolutions are recipes in `data/evolutions.json`. A recipe stays hidden until its target species exists in the roster. See `docs/alternate-evolutions.md`. Check recipes with `node scripts/validate-recipes.mjs`.

## Story

Story is the eight-chapter story *Watch With Me*, set in the city of Kiriath. A content warning opens first. The handlers are grown professionals. The player is a night rail dispatcher who diverted Freight 441 onto the East Yard and wrote the lie into the log. Three months later a Glory returns to the tower, and PENIEL pulls the dispatcher and partner into the count. Scenes are stored in `data/story/`. The story view shows the speaking character or a simple human emblem, keeps narration unlabeled, and lets you tap Continue. Progress lives with the collection, so it survives a new egg, and it travels with export, import, and cloud save. Saves from an earlier story, including an earlier edition of *Watch With Me*, restart cleanly and say so once. The partner's personality changes what they say and want. Care, bond, and growth open or close choices. Story fights use the normal battle screen. The road has four endings.

## Install

The game can be added to a phone home screen. Android browsers that support install will offer it. On iPhone, use Share, then Add to Home Screen. After install, shortcuts can open Story or Care. A web app cannot place a live widget on the home screen. Offline play works for the single-player shell after the first visit. Online requests are never stored for offline use.

Care menu:

- Feed offers meat for hunger or protein for strength.
- Train is a short timing minigame.
- Clean removes mess.
- Sleep puts the pet to bed. Lights should go off while it sleeps.
- Scold answers a false discipline call and raises Discipline.
- Praise raises Happiness, and can raise Discipline when the pet is already happy. Praise has a cooldown and a per-stage limit. A discipline call needs Scold, not Praise.

Status shows Hunger, Strength, Happiness, Discipline, Energy, Health, Weight, Power, Effort, Mistakes, win rate, and age.

Special items use original names:

- Glowseed: earned by praising well
- Sparkchip: earned by winning battles
- Calmribbon: earned by answering discipline calls
- Dawncrest: earned from a 3-day visit streak

Items sit in a small bag and can unlock evolution routes listed in `data/digimon.json`. A used item is consumed.

Other rules:

- Hunger, strength, happiness, energy, and discipline change over time, including while the tab is closed.
- Offline catch-up simulates up to 72 hours. The first 2 hours use fine steps, then coarser steps. Freeze is the way to pause.
- Battles unlock at Rookie and use attributes, power, and win rate.
- Prolonged neglect can end the pet's life and return you to an egg.
- New Egg asks for confirmation before wiping a living pet.
- Options can export or import a save file, so a pet can move from GitHub Pages to another host.
- Music and effects are generated in the browser, muted by default, and have separate Options toggles.
- Fast pace is the default. Classic pace uses longer clocks.
- Sprites use `assets/animations/player.js`. If a sheet fails, the CSS placeholder is shown.

Stages are Baby, Rookie, Champion, and Ultimate. Each starter has a usual line. Care, training, battles, happiness, discipline, and items can send the same Digimon down different routes, using only species already in the animation set.

Existing saves are migrated. Old starter ids and placeholder ids still map onto the current roster.

## Technical / Backend

- Data-driven design (JSON entries for every Digimon)
- Local save + optional cloud save
- Web-based (runs in browser)
- WebSocket multiplayer

Local save always works in this browser. Cloud save and WebSocket multiplayer are optional. If `config.js` has an empty `serverUrl` and the page is not served by the Worker, the game stays in single-player.

`config.js` is the one place to set the server and the sprite host:

```js
window.VPET_CONFIG = {
  serverUrl: "",
  assetBase: "",
};
```

- Leave `serverUrl` empty to auto-detect. The Worker answers `/api/health` on the same origin. GitHub Pages has no API, so it stays offline unless you set `serverUrl` to the Worker URL.
- Leave `assetBase` empty to load sprites from `assets/animations`. Set it to an R2 public URL when the sprite library no longer fits in the repo or on Workers static assets.

Every Digimon is a JSON entry in `data/digimon.json`. Shared clocks, items, and opponents live in `data/game-config.json`. `creatures.js` loads those files at runtime.

## Edit the creature roster

Edit `data/digimon.json`. Each entry looks like this:

```json
{
  "id": "botamon",
  "name": "Botamon",
  "stage": "baby",
  "color": "#2b2b2b",
  "accent": "#6b6b6b",
  "shape": "blob",
  "attribute": "Free",
  "power": 6,
  "sprite": "",
  "evolves": [{ "to": "agumon" }]
}
```

- Keep `id` matching `assets/animations/index.json` if you want the animated sprites.
- Evolution rules are checked in order. The first match wins.
- Useful rule fields include `minHappiness`, `minDiscipline`, `minTrain`, `minCareMistakes`, `minBattles`, `minWinRate`, `needItem`, and `minAgeMs`.
- `needItem` must match an id in `data/game-config.json`.
- Each Digimon entry also has an original `blurb` used by the Book.
- Stage lengths, Fast/Classic clocks, items, eggs, and personalities are in `data/game-config.json`.

Open `assets/animations/gallery.html` to preview every animation.

## Polish / Extra Features

- Daily login / care bonuses
- Special evolution items or eggs
- Digimon personalities or quirks based on care
- Sound effects + simple music
- Collection / encyclopedia view

A first visit each calendar day grants a small happiness bonus and keeps a streak. Three care actions in a day grant a daily care bonus. A 3-day streak unlocks the Dawn Egg and Dawncrest. Five lifetime battle wins unlock the Spark Egg. Raising a baby unlocks that baby's egg for the next hatch.

Care history shapes a personality such as Gentle, Eager, Bold, Picky, Sleepy, Steady, or Stubborn. A new hatch starts Curious, then the strongest care pattern wins. Each quirk slightly changes praise, training, battles, feeding, sleep, or discipline. The daily visit bonus waits if you open the page on an egg, then applies when that egg hatches.

The Book records Digimon you have raised or met. It uses the existing animation sprites and original notes. Book progress stays after death or New Egg.

## Multiplayer

These are built and need the optional server:

- Online battles (1v1 or more, up to 4). The server resolves each round.
- Trading Digimon. Both sides confirm, then the cloud saves swap together.
- Friend visits (see someone else's Digimon) with preset reactions only.
- Leaderboards / rankings, scored from the uploaded cloud save.
- Shared or asynchronous care events: snack, cheer, and clean gifts.

Open More, then Online. The first visit creates a device account, a friend code, and a recovery code. There is no password. Rankings, trades, and visits use the cloud save. There is no free-text public chat.

## Run the server locally

```bash
npm install
npm run stage
npx wrangler d1 execute digimon-vpet --local --file worker/schema.sql
npx wrangler dev --local --port 8787
```

`npm run stage` copies only the public game files into `public/`, which Wrangler serves. That folder is generated and git-ignored, so `node_modules` and server source are not uploaded.

Then open `http://127.0.0.1:8787/`. Use two browser profiles to try a battle, visit, or trade. `python3 -m http.server 8765` still runs single-player with no server.

## Deploy

Do not deploy from this repo until the owner is ready. Nothing here creates a Cloudflare account.

1. Create a Cloudflare account and install Node.
2. From this folder, run `npm install` and `npx wrangler login`.
3. Run `npx wrangler d1 create digimon-vpet` and paste the returned `database_id` into `wrangler.toml`.
4. Run `npx wrangler d1 execute digimon-vpet --remote --file worker/schema.sql`.
5. Add the final site origin to `ALLOWED_ORIGINS` in `wrangler.toml`. Keep `https://nunuprojects.github.io` if GitHub Pages should call the Worker.
6. Run `npx wrangler deploy`.
7. If the game stays on GitHub Pages, set `serverUrl` in `config.js` to the Worker URL, for example `https://digimon-vpet.<account>.workers.dev`.
8. Optional large sprite library: enable R2, create a public bucket, upload `assets/animations`, allow the site origin in the bucket CORS rules, and set `assetBase` in `config.js` to that public URL.

Workers, D1, and SQLite Durable Objects can run on the Workers free plan. R2 has a free monthly allowance, but enabling R2 asks for a payment method. Stay inside the free limits or Cloudflare can bill the overage.

The owner needs to provide the Cloudflare account, Wrangler login, the D1 database id, the allowed origins, and, only if sprites move to R2, an R2 subscription with a payment method.

## Try later stages quickly

Add query parameters to the page URL. These work only on localhost. They overwrite the current save, so use them on a test browser profile if you want to keep a real pet. The live site ignores them.

| URL | Effect |
| --- | --- |
| `?speed=20` | 20x faster clocks, including evolution timers |
| `?pace=classic` | Use the slower Classic clocks |
| `?stage=rookie` | Jump to Agumon |
| `?stage=champion` | Jump to Greymon |
| `?stage=ultimate` | Jump to MetalGreymon |
| `?mistakes=4` | Set care mistakes |
| `?sick=1` | Start sick |
| `?hungry=1` | Empty hunger |
| `?debug=1` | Expose `window.__vpet` helpers in the console |
| `?wins=5` | With a stage jump, set battle wins |
| `?fixtures=1` | Local only. Loads test species and recipes that production never ships |

Example: `index.html?stage=rookie&speed=10`

`window.__vpet.forceEvolve()` jumps the current stage timer forward when debug mode is on. `window.__vpet.setStreak(3)` unlocks the Dawn Egg and Dawncrest for testing.

## Local check

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765/`. This is single-player only. Use the Worker steps above for online play.
