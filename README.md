# Digimon V-Pet

Static browser V-pet hosted on GitHub Pages from the repo root at `/digimon-vpet/`.

No build step is required. Open `index.html` through any static server, or use the published Pages site. Paths are relative.

This repo publishes the playable site and the animation set in `assets/animations/`.

## Play

Hatch an egg, care for the Baby, and keep the save in this browser.

The core loop:

- Hunger, strength, happiness, energy, and health use heart meters.
- Feed offers meat for hunger or protein for strength. Stuffing meat until the pet refuses counts as an overfeed.
- Lights should go off at bedtime. Leaving them on, or waking a sleeper, is tracked separately from care mistakes.
- Freeze pauses aging and care until you thaw the pet.
- Pace can be Fast or Classic. Fast is the default for a browser tab.
- The pet calls for attention when hungry, dirty, sick, tired, or lonely. Ignoring a call is a care mistake.
- Mess appears over time and after meals. Clean it before it piles up.
- Feeding when full overfeeds, adds weight, and can cause sickness.
- Weight matters in battle and is shown against an ideal range for the current stage.
- Rest puts the pet to sleep so energy can recover.
- Heal cures sickness or battle injuries.
- Train is a short timing minigame. Strength only rises on a good result, and energy is spent either way.
- Battles unlock at Rookie. Wins and losses are recorded and affect later evolution.
- Prolonged neglect can end the pet's life and return you to an egg.
- New Egg asks for confirmation before wiping a living pet.
- Sound is generated in the browser, muted by default, and can be toggled.
- Sprites use the animation player in `assets/animations/player.js`. If a sheet fails to load, the CSS placeholder is shown instead.

Stages are Baby, Rookie, Champion, and Ultimate. Each starter has a usual line, for example Botamon to Agumon to Greymon to MetalGreymon. Care mistakes, training, and battle results can cross a pet onto another species already in the animation set.

Fast pace keeps Baby short so a new player sees a Rookie quickly. Classic pace uses longer hearts, calls, and stage timers. Switch Pace on the device.

More detail on the source rules is in `docs/vpet-research.md`.

If the tab was closed, the game catches up on return, capped at 8 hours.

Existing `digimon-vpet-save-v1` saves are migrated to the new format. Saves from the earlier placeholder roster are also remapped onto the matching species. A migrated starter keeps its identity, age, weight, and strength, and growth continues from Baby.

## Edit the creature roster

All creatures, evolution rules, stage timing, and computer opponents live in `creatures.js`.

Each creature looks like this:

```js
botamon: {
  id: "botamon",
  name: "Botamon",
  stage: "baby",
  color: "#2b2b2b",
  accent: "#6b6b6b",
  shape: "blob",
  sprite: "",
  evolves: [{ to: "agumon" }],
}
```

- Keep species ids matching `assets/animations/index.json` if you want the animated sprites.
- Evolution rules are checked in order. The first match wins.
- `minAgeMs` can delay a fallback evolution so care, training, and battles still matter.
- Stage lengths are `durationMs` in `STAGES`.
- `LEGACY_IDS` maps old placeholder save ids onto the current species.

Open `assets/animations/gallery.html` to preview every animation.

## Try later stages quickly

Add query parameters to the page URL. These overwrite the current save, so use them on a test browser profile if you want to keep a real pet.

| URL | Effect |
| --- | --- |
| `?speed=20` | 20x faster clocks, including evolution timers |
| `?pace=classic` | Use the slower Classic clocks |
| `?stage=rookie` | Jump to Agumon |
| `?stage=champion` | Jump to Greymon |
| `?stage=ultimate` | Jump to MetalGreymon |
| `?stage=rookie&wins=3&effort=4` | Rookie with a battle and training record |
| `?mistakes=4` | Set care mistakes |
| `?sick=1` | Start sick |
| `?mess=3` | Start with mess |
| `?hungry=1` | Empty hunger |
| `?debug=1` | Expose `window.__vpet` helpers in the console |

Older aliases still work: `child` jumps to Rookie, `adult` to Champion, and `perfect` to Ultimate.

Example: `index.html?stage=rookie&speed=10`

`window.__vpet.forceEvolve()` jumps the current stage timer forward when debug mode is on.

## Local check

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765/`.
