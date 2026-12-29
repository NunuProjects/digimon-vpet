# Digimon V-Pet

Static browser V-pet hosted on GitHub Pages from the repo root at `/digimon-vpet/`.

No build step is required. Serve the folder over HTTP so the browser can load the JSON data files. Paths are relative.

This repo publishes the playable site, the JSON roster, and the animation set in `assets/animations/`.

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

The handheld screen shows the pet. OK opens a compact menu. Left and Right change the highlighted choice. Back returns. Arrow keys, Enter, and Esc do the same thing. Book opens the collection. On the egg screen, Left and Right choose an unlocked egg.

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

Cloud save and WebSocket multiplayer are planned and are not implemented. The current game saves in this browser only.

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

## Planned features

### Multiplayer

These are planned and are not in the current game:

- Online battles (1v1 or more)
- Trading Digimon
- Friend visits (see someone else's Digimon)
- Leaderboards / rankings
- Shared or asynchronous care events

## Try later stages quickly

Add query parameters to the page URL. These overwrite the current save, so use them on a test browser profile if you want to keep a real pet.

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

Example: `index.html?stage=rookie&speed=10`

`window.__vpet.forceEvolve()` jumps the current stage timer forward when debug mode is on. `window.__vpet.setStreak(3)` unlocks the Dawn Egg and Dawncrest for testing.

## Local check

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765/`.
