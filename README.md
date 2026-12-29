# Digimon V-Pet

Static browser V-pet hosted on GitHub Pages from the repo root at `/digimon-vpet/`.

No build step is required. Open `index.html` through any static server, or use the published Pages site. Paths are relative.

This repo publishes only the playable site. Local reference dumps and unapproved sprite candidates stay out of the public files.

## Play

Hatch an egg, care for the Baby I, and keep the save in this browser.

The core loop:

- Hunger, happiness, energy, and health use heart meters.
- The pet calls for attention when hungry, dirty, sick, tired, or lonely. Ignoring a call is a care mistake.
- Mess appears over time and after meals. Clean it before it piles up.
- Feeding when full overfeeds, adds weight, and can cause sickness.
- Weight matters in battle and is shown against an ideal range for the current stage.
- Rest puts the pet to sleep so energy can recover.
- Heal cures sickness or battle injuries.
- Train is a short timing minigame. Strength only rises on a good result, and energy is spent either way.
- Battles unlock at Child. Wins and losses are recorded and affect later evolution.
- Prolonged neglect can end the pet's life and return you to an egg.
- New Egg asks for confirmation before wiping a living pet.
- Sound is generated in the browser, muted by default, and can be toggled.

Early stages are short so a new player can see Baby II in about a minute and a half, and Child a few minutes after that.

If the tab was closed, the game catches up on return, capped at 8 hours.

Existing `digimon-vpet-save-v1` saves are migrated to the new format. A migrated pet keeps its starter identity, age, weight, and strength, and growth continues from Baby I so the new stages can play out.

## Edit the creature roster

All creatures, evolution rules, stage timing, and computer opponents live in `creatures.js`.

Each creature looks like this:

```js
botamon: {
  id: "botamon",
  name: "Botamon",
  stage: "baby1",
  color: "#2b2b2b",
  accent: "#6b6b6b",
  shape: "blob",
  sprite: "",
  evolves: [{ to: "baby2-a" }],
}
```

- Keep the existing Baby I ids if you want old saves to keep matching.
- Later forms currently use placeholder names such as `Child Form A`.
- Set `sprite` to a relative path such as `"sprites/botamon.png"` when art is ready. An empty string keeps the CSS placeholder.
- `sprites/` is gitignored so local art dumps are not published by accident.
- Evolution rules are checked in order. The first match wins, so put the strict rule first and a fallback `{ to: "next-id" }` last.
- Stage lengths are `durationMs` in `STAGES`.

Do not add official artwork, traced sprites, logos, or franchise audio.

## Try later stages quickly

Add query parameters to the page URL. These overwrite the current save, so use them on a test browser profile if you want to keep a real pet.

| URL | Effect |
| --- | --- |
| `?speed=20` | 20x faster clocks, including evolution timers |
| `?stage=child` | Jump to Child Form A |
| `?stage=adult` | Jump to Adult Form A |
| `?stage=perfect` | Jump to Perfect Form A |
| `?stage=ultimate` | Jump to Ultimate Form A |
| `?stage=child&wins=3&effort=4` | Child with a battle and training record |
| `?mistakes=4` | Set care mistakes |
| `?sick=1` | Start sick |
| `?mess=3` | Start with mess |
| `?hungry=1` | Empty hunger |
| `?debug=1` | Expose `window.__vpet` helpers in the console |

Example: `index.html?stage=child&speed=10`

`window.__vpet.forceEvolve()` jumps the current stage timer forward when debug mode is on.

## Local check

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765/`.
