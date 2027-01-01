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
