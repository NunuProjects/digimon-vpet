# Digi Reclaim

Incremental Digimon game. Reclaim a corrupted Digital World as a Tamer.

This folder is separate from the V-pet in the repo root. Saves use `digi-reclaim-save-v1`.

## Assets

Copy the packed animation runtime into `assets/animations/` before playing. The player fetches JSON and scripts, so serve over HTTP.

```html
<script src="assets/animations/player.js"></script>
```

Open `assets/animations/gallery.html` to preview species.

## Play locally

From this folder:

```bash
python3 -m http.server 8777
```

Then open `http://localhost:8777/`.

## Cloudflare

This game deploys as its own Worker, `digi-reclaim`, with static assets. It does not replace the V-pet Worker.

Live site: https://digi-reclaim.nunuprojects.workers.dev/

`worker/index.js` serves cloud saves at `/api/save` and leaderboards, duels, and trades under `/api/social/` from the D1 database `digi-reclaim-saves`. Run `npx wrangler dev` to try them locally. A plain static server runs everything except cloud saves.

## Balance

`node tools/simulate.js 5 5` plays full runs headlessly and prints when each milestone lands.

## Story and online play

`js/story.js` holds the 28 cinematic scenes of the campaign. Scenes can be replayed from Records or turned off in Settings.

`worker/online.js` serves the online hub under `/api/social/o/`: leaderboards, the ranked arena, weekly cups, the World Boss, friends, guilds, and the market. `worker/ai.js` simulates a cohort of AI tamers that start alongside each player and progress at a realistic pace. After changing evolution lines, run `node tools/build-lines.js` to refresh `worker/lines.js`.

`worker/plus.js` adds monthly ranked seasons, guild territory wars, duel history and replays, live duels, lending, island visits, tamer cards, and fair-play checks. Ranked duels need a server-issued ticket, and score gains draw from a budget that refills over time.

The campaign in `js/story.js` has seven choices that lead to four endings, plus recruitable allies and partner side stories. The Glitch Depths roguelike dungeon, skill trees, nicknames, notifications, and the Root Access prestige layer live in `js/game.js`.

`worker/more.js` adds weekly tournaments, live co-op raids, nemeses, and shared island decorations. Counters, team ultimates, two-phase bosses, daily missions, research, chip forging, care, seasonal events, bounties, and the stats dashboard live in `js/game.js`.

`js/fx.js` draws battle effects, `js/audio.js` holds the composed soundtrack, and `js/field.js` paints each zone's landmarks and weather. Arc II lives in `js/story.js`. Run `LEVELS=1 node tools/simulate.js` to see per-level pacing.
